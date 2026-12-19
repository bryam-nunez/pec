import { readFile } from "node:fs/promises";
import { Schema } from "effect";
import { Coordinate, type RailPath } from "../../interfaces/rail-path.ts";
import type { RailwayRoute } from "./railway-data.ts";
import { align, type Anchor } from "./railway-alignment.ts";
import { type Connect, railwayGraph } from "./railway-graph.ts";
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

export async function estimateLinks(
  path: RailPath,
  trip: RailTrip,
  route: RailwayRoute,
  load = loadGraph,
): Promise<RailPath> {
  const ranges = route.railSections;
  if (!ranges || ranges.length < 2) return path;
  const stops = trip.scheduled?.detail?.stops;
  if (!stops?.length) return path;
  const line = route.geometry.map(({ longitude, latitude }): Coordinate => [longitude, latitude]);
  const anchors = align(
    line,
    stops.map((stop) => trip.table.coordinates?.[stop.stationCode]),
  );
  if (!anchors) return path;
  const gaps = ranges.slice(1).map(([start], i) => ({ from: ranges[i][1] - 1, to: start }));
  return bridge(path, anchors, gaps, load);
}

export type Span = { from: number; to: number };
export async function bridge(
  path: RailPath,
  anchors: Anchor[],
  gaps: Span[],
  load = loadGraph,
): Promise<RailPath> {
  if (!gaps.length) return path;
  const connect = await load();
  if (!connect) return path;
  const links = gaps.map(({ from, to }, i) => {
    const via = anchors.filter(({ at }) => at >= from && at <= to).map((a) => a.point);
    const section = path.sections[i];
    return connect(section[section.length - 1], path.sections[i + 1][0], via) ?? null;
  });
  return links.some(Boolean) ? { ...path, links } : path;
}
