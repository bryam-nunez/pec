import { readFile } from "node:fs/promises";
import { Schema } from "effect";
import { Coordinate, type RailPath } from "../../interfaces/rail-path.ts";
import type { RailwayRoute } from "./railway-data.ts";
import { align, distance, type Anchor } from "./railway-alignment.ts";
import { type Connection, type RailwayGraph, railwayGraph } from "./railway-graph.ts";
import { retracedHeading } from "./railway-direction.ts";
import type { RailTrip } from "./timetable.ts";

const decode = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      type: Schema.Literal("MultiLineString"),
      coordinates: Schema.Array(Schema.Array(Coordinate)),
    }),
  ),
);
const files = {
  overview: "maps/railways.geojson",
  detail: "maps/railways-detail.geojson",
  narrow: "maps/railways-narrow.geojson",
  fine: "maps/railways-fine.geojson",
};
type MapLayer = keyof typeof files;
const graphs: Partial<Record<MapLayer, Promise<RailwayGraph | undefined>>> = {};

function loadGraph(layer: MapLayer): Promise<RailwayGraph | undefined> {
  const file = files[layer];
  graphs[layer] ??= readFile(file, "utf8")
    .then(decode)
    .then((map) => railwayGraph(map.coordinates, layer === "overview" ? "overview" : "detail"))
    .catch(() => undefined);
  return graphs[layer];
}

// The December feed places Medina AV at the conventional station. Match only
// the known bad record, leaving corrected feeds and other stations untouched.
function stationPoint(code: string, point?: Coordinate): Coordinate | undefined {
  if (code === "08240" && point?.[0] === -4.910071 && point[1] === 41.317459)
    return [-4.923183, 41.290633]; // https://www.wikidata.org/wiki/Q24568348
  return point;
}

function providerAnchors(
  line: Coordinate[],
  stops: (Coordinate | undefined)[],
): Anchor[] | undefined {
  // A verified terminal can span several platforms. Only pin a missed terminal
  // to the corresponding end, never to an arbitrary point farther down the line.
  const first = stops[0];
  const last = stops.at(-1);
  const end = line[line.length - 1];
  if (first && distance(first, line[0]) <= 500 && !align(line, [first])) stops[0] = line[0];
  if (last && distance(last, end) <= 500 && !align(line, [last])) stops[stops.length - 1] = end;
  return align(line, stops);
}

// Routes can disambiguate a segment shared by several longer rail trips.
// Never stitch parts of different trips or skip a scheduled stop.
function verifiedStops(trip: RailTrip, route: RailwayRoute): boolean {
  const scheduled = trip.scheduled?.detail?.stops;
  const codes = route.stops.map((stop) => stop.stationCode);
  if (codes.length < 2) return false;
  if (scheduled)
    return (
      scheduled.length === codes.length &&
      scheduled.every((stop, i) => stop.stationCode === codes[i])
    );
  if (!Object.hasOwn(trip.table.trips, trip.key)) return false;
  const sameTrain = trip.table.trips[trip.key].some((record) =>
    record.some((code, i) => code === codes[0] && codes.every((id, j) => record[i + j] === id)),
  );
  if (sameTrain) return true;
  // A different service can corroborate the geometry only. Do not copy its
  // schedule or accept a shorter segment of another train's journey.
  if (!trip.key.startsWith("long_distance:")) return false;
  return Object.entries(trip.table.trips).some(
    ([key, records]) =>
      key.startsWith("long_distance:") &&
      records.some(
        (record) => record.length === codes.length && codes.every((code, i) => record[i] === code),
      ),
  );
}

const isCoordinate = Schema.is(Coordinate);

function matchedPoints(
  trip: RailTrip,
  route: RailwayRoute,
  line: Coordinate[],
): (Coordinate | undefined)[] {
  const stops = route.stops;
  return stops.map(({ stationCode, longitude, latitude }) => {
    const point = stationPoint(stationCode, trip.table.coordinates?.[stationCode]);
    if (point && align(line, [point])) return point;
    const pin = [longitude, latitude];
    return isCoordinate(pin) && align(line, [pin]) ? pin : point;
  });
}

export async function estimateLinks(
  path: RailPath,
  trip: RailTrip,
  route: RailwayRoute,
  load = loadGraph,
): Promise<RailPath> {
  const ranges = route.railSections;
  if (!ranges || ranges.length < 2) return path;
  if (!verifiedStops(trip, route)) return path;
  const line = route.geometry.map(({ longitude, latitude }): Coordinate => [longitude, latitude]);
  const anchors = providerAnchors(line, matchedPoints(trip, route, line));
  if (!anchors) return path;
  const gaps = ranges.slice(1).map(([start], i) => ({ from: ranges[i][1] - 1, to: start }));
  return bridge(path, anchors, gaps, load);
}

export type Span = { from: number; to: number };
type Gap = Span & { before: readonly Coordinate[]; after: readonly Coordinate[] };
type Estimate = { gap: Gap; link: Coordinate[] };

function connect(
  graph: RailwayGraph,
  { from, to, before, after }: Gap,
  anchors: Anchor[],
  retryHeading = false,
): Connection {
  const via = anchors.filter(({ at }) => at >= from && at <= to).map((a) => a.point);
  // A platform can project just outside a gap, on the last or first known segment.
  const entryStop = anchors.findLast(({ at }) => at >= from - 1 && at < from)?.point;
  const exitStop = anchors.find(({ at }) => at > to && at <= to + 1)?.point;
  const original = { before, after, entryStop, exitStop };
  const neighbours = retryHeading ? retracedHeading(original) : original;
  if (!neighbours) return undefined;
  return graph.connect(before[before.length - 1], after[0], via, neighbours);
}

// Timetable shapes can drift away from tunnels. Walk back over unmapped points
// only, keeping at least one original edge on each side.
function inset(section: readonly Coordinate[], graph: RailwayGraph, step: 1 | -1): number {
  let index = step === 1 ? 0 : section.length - 1;
  let metres = 0;
  for (let count = 0; count <= 32 && count <= section.length - 2; count++) {
    if (metres > 2000) break;
    if (graph.nearTrack(section[index])) return count;
    metres += distance(section[index], section[index + step]);
    index += step;
  }
  return -1;
}

function extend(gap: Gap, graph: RailwayGraph): Gap | undefined {
  const left = inset(gap.before, graph, -1);
  const right = inset(gap.after, graph, 1);
  if (left < 0 || right < 0 || left + right === 0) return undefined;
  return {
    from: gap.from - left,
    to: gap.to + right,
    before: gap.before.slice(0, gap.before.length - left),
    after: gap.after.slice(right),
  };
}

function detailedLink(
  detail: RailwayGraph,
  gap: Gap,
  anchors: Anchor[],
  source: RailPath["source"],
): Estimate | "ambiguous" | "exhausted" | undefined {
  const direct = connect(detail, gap, anchors);
  if (Array.isArray(direct)) return { gap, link: direct };
  if (direct !== undefined) return direct;
  if (source === "provider") {
    const retry = connect(detail, gap, anchors, true);
    return Array.isArray(retry) ? { gap, link: retry } : undefined;
  }
  if (!anchors.some(({ at }) => at >= gap.from && at <= gap.to)) return undefined;
  const expanded = extend(gap, detail);
  if (!expanded) return undefined;
  const link = connect(detail, expanded, anchors);
  return Array.isArray(link) ? { gap: expanded, link } : undefined;
}

async function narrowLink(
  gap: Gap,
  graph: RailwayGraph,
  anchors: Anchor[],
  load: typeof loadGraph,
): Promise<Estimate | undefined> {
  // Use one gauge for the whole gap. A disputed mainline is never a reason to switch.

  if (graph.nearTrack(gap.before[gap.before.length - 1]) && graph.nearTrack(gap.after[0]))
    return undefined;
  const narrow = await load("narrow");
  const result = narrow && detailedLink(narrow, gap, anchors, "provider");
  return typeof result === "string" ? undefined : result;
}

export async function bridge(
  path: RailPath,
  anchors: Anchor[],
  gaps: Span[],
  load = loadGraph,
): Promise<RailPath> {
  if (!gaps.length) return path;
  const overview = await load("overview");
  let sections = path.sections;
  const links: (Coordinate[] | null)[] = [];
  let detail: RailwayGraph | undefined;
  async function resolveDetail(
    graph: RailwayGraph,
    gap: Gap,
    overviewResult: Connection,
  ): Promise<Estimate | undefined> {
    const result = detailedLink(graph, gap, anchors, path.source);
    if (result === "ambiguous" && path.source === "provider") {
      const fine = await load("fine");
      const link = fine && connect(fine, gap, anchors);
      return Array.isArray(link) ? { gap, link } : undefined;
    }
    if (typeof result === "string") return undefined;
    if (result || overviewResult === "ambiguous") return result;
    return path.source === "provider" ? narrowLink(gap, graph, anchors, load) : undefined;
  }

  async function resolve(gap: Gap): Promise<Estimate | undefined> {
    const link = overview && connect(overview, gap, anchors);
    if (Array.isArray(link)) return { gap, link };
    if (link === "exhausted" || (link === "ambiguous" && path.source !== "provider"))
      return undefined;
    detail ??= await load("detail");
    return detail && resolveDetail(detail, gap, link);
  }
  for (const [i, span] of gaps.entries()) {
    const gap = { ...span, before: sections[i], after: sections[i + 1] };
    const result = await resolve(gap);
    if (result && result.gap !== gap) {
      sections = sections.toSpliced(i, 2, result.gap.before, result.gap.after);
    }
    links.push(result?.link ?? null);
  }
  return links.some(Boolean) ? { ...path, sections, links } : path;
}
