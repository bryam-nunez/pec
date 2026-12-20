import type { Coordinate, RailPath } from "../../../../interfaces/rail-path.ts";
import { align, type Anchor, distance, position } from "../pure/railway-alignment.ts";
import { bridge, type Span } from "./railway-links.ts";
import type { LoadGraph } from "./track-network/service.ts";
import type { RailTrip } from "./timetable.ts";

// Check the original edge before clipping. A short slice of a long jump is still uncertain.
function denseRuns(line: readonly Coordinate[], first: number, last: number): Span[] {
  const runs: Span[] = [];
  for (let i = Math.floor(first); i < last; i++) {
    if (distance(line[i], line[i + 1]) > 1000) continue;
    const previous = runs.at(-1);
    const to = Math.min(last, i + 1);
    if (previous?.to === i) previous.to = to;
    else runs.push({ from: Math.max(i, first), to });
  }
  return runs;
}

function section(line: readonly Coordinate[], { from, to }: Span): Coordinate[] {
  return [
    position(line, from),
    ...line.slice(Math.floor(from) + 1, Math.ceil(to)),
    position(line, to),
  ];
}

function clip(
  line: readonly Coordinate[],
  anchors: Anchor[],
  load: LoadGraph,
): Promise<RailPath> | undefined {
  if (anchors.length < 2) return undefined;
  const first = anchors[0].at;
  const last = anchors[anchors.length - 1].at;
  const runs = denseRuns(line, first, last);
  if (!runs.length) return undefined;
  const sections = runs.map((run) => section(line, run));
  const partial = runs.length > 1 || runs[0].from > first || runs[runs.length - 1].to < last;
  const gaps = runs.slice(1).map(({ from }, i) => ({ from: runs[i].to, to: from }));
  return bridge({ source: "timetable", sections, partial }, anchors, gaps, load);
}

function scheduledLine(table: RailTrip["table"], key: string): readonly Coordinate[] | undefined {
  const id = table.shapeIds?.[key];
  return id ? table.shapes?.[id] : undefined;
}

export function localPath(
  { table, key, scheduled }: RailTrip,
  load: LoadGraph,
): Promise<RailPath> | undefined {
  const line = scheduledLine(table, key);
  const stops = scheduled?.detail?.stops;
  const coordinates = table.coordinates;
  if (!line || !stops || !coordinates) return undefined;
  const stations = stops.map((stop) => coordinates[stop.stationCode]);
  const path = orientedPath(line, stations, load);
  if (!scheduled.coverage) return path;
  return path && path.then((segment) => ({ ...segment, partial: true }));
}

function orientedPath(
  line: readonly Coordinate[],
  stations: readonly Coordinate[],
  load: LoadGraph,
): Promise<RailPath> | undefined {
  const forward = align(line, stations);
  if (forward) return clip(line, forward, load);
  const reverse = line.toReversed();
  const backward = align(reverse, stations);
  return backward && clip(reverse, backward, load);
}
