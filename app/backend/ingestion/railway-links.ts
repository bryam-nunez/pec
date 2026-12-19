import { readFile } from "node:fs/promises";
import { Schema } from "effect";
import { Coordinate, type RailPath } from "../../interfaces/rail-path.ts";
import type { RailwayRoute } from "./railway-data.ts";
import { type Connect, distance, railwayGraph } from "./railway-graph.ts";
import type { RailTrip } from "./timetable.ts";

const decode = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      type: Schema.Literal("MultiLineString"),
      coordinates: Schema.Array(Schema.Array(Coordinate)),
    }),
  ),
);
let graph: Promise<Connect | undefined> | undefined;

function loadGraph(): Promise<Connect | undefined> {
  graph ??= readFile("maps/railways.geojson", "utf8")
    .then(decode)
    .then((map) => railwayGraph(map.coordinates))
    .catch(() => undefined);
  return graph;
}

export function nearest(line: readonly Coordinate[], station: Coordinate | undefined): number {
  if (!station) return -1;
  let index = -1;
  let best = 250;
  for (const [i, point] of line.entries()) {
    const metres = distance(point, station);
    if (metres <= best) {
      best = metres;
      index = i;
    }
  }
  return index;
}

type Anchor = { at: number; point: Coordinate };
function scheduledAnchors(trip: RailTrip, route: RailwayRoute): Anchor[] | undefined {
  const stops = trip.scheduled?.detail?.stops;
  if (!stops?.length) return undefined;
  const line = route.geometry.map(({ longitude, latitude }): Coordinate => [longitude, latitude]);
  const anchors: Anchor[] = [];
  let previous = -1;
  for (const stop of stops) {
    const point = trip.table.coordinates?.[stop.stationCode];
    if (!point) return undefined;
    const at = nearest(line, point);
    if (at <= previous) return undefined;
    previous = at;
    anchors.push({ at, point });
  }
  return anchors;
}

export async function estimateLinks(
  path: RailPath,
  trip: RailTrip,
  route: RailwayRoute,
  load = loadGraph,
): Promise<RailPath> {
  const ranges = route.railSections;
  if (!ranges || ranges.length < 2) return path;
  const anchors = scheduledAnchors(trip, route);
  if (!anchors) return path;
  const connect = await load();
  if (!connect) return path;
  const links = ranges.slice(1).map(([start], i) => {
    const last = ranges[i][1] - 1;
    const via = anchors.filter(({ at }) => at >= last && at <= start).map((a) => a.point);
    const section = path.sections[i];
    return connect(section[section.length - 1], path.sections[i + 1][0], via) ?? null;
  });
  return links.some(Boolean) ? { ...path, links } : path;
}
