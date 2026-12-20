import type { Coordinate } from "../../../../interfaces/rail-path.ts";
import { distance, fraction, position, stationToleranceMetres } from "./railway-alignment.ts";

export type Neighbours = {
  before: readonly Coordinate[];
  after: readonly Coordinate[];
  entryStop?: Coordinate;
  exitStop?: Coordinate;
};

function heading(a: Coordinate, b: Coordinate): number {
  const east = (b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180);
  return Math.atan2(b[1] - a[1], east);
}

// Ignore tiny repeated fixes in the provider geometry when reading the approach.
function incoming(section: readonly Coordinate[]): number | undefined {
  const end = section[section.length - 1];
  const previous = section.findLast((p) => distance(p, end) >= 1);
  return previous && heading(previous, end);
}

function outgoing(section: readonly Coordinate[]): number | undefined {
  const start = section[0];
  const next = section.find((p) => distance(start, p) >= 1);
  return next && heading(start, next);
}

function allowed(
  approach: number | undefined,
  onward: number | undefined,
  point: Coordinate,
  stops: readonly Coordinate[],
): boolean {
  if (approach === undefined || onward === undefined) return true;
  if (Math.cos(onward - approach) > Math.cos((150 * Math.PI) / 180)) return true;
  return stops.some((stop) => distance(point, stop) <= stationToleranceMetres);
}

// Stops are known before the search. An unsupported turn cannot become valid later.
export function canContinue(
  previous: Coordinate | undefined,
  point: Coordinate,
  next: Coordinate,
  stops: readonly Coordinate[],
): boolean {
  return !previous || allowed(heading(previous, point), heading(point, next), point, stops);
}

// Compare the tracks themselves. The short offset to a projected track is not a turn.
export function followsDirection(
  line: readonly Coordinate[],
  stops: readonly Coordinate[],
  neighbours?: Neighbours,
): boolean {
  if (!neighbours) return true;
  const { before, after, entryStop, exitStop } = neighbours;
  const last = line.length - 1;
  return (
    allowed(
      incoming(before),
      heading(line[0], line[1]),
      line[0],
      entryStop ? [...stops, entryStop] : stops,
    ) &&
    allowed(
      heading(line[last - 1], line[last]),
      outgoing(after),
      line[last],
      exitStop ? [...stops, exitStop] : stops,
    )
  );
}

// Each join costs up to one corridor width at a right angle.
export function joinPenalty(line: readonly Coordinate[], neighbours?: Neighbours): number {
  if (!neighbours) return 0;
  const entry = incoming(neighbours.before);
  const exit = outgoing(neighbours.after);
  const last = line.length - 1;
  const startCost = entry === undefined ? 0 : 1 - Math.cos(heading(line[0], line[1]) - entry);
  const endCost = exit === undefined ? 0 : 1 - Math.cos(heading(line[last - 1], line[last]) - exit);
  return 15 * (startCost + endCost);
}

// Look outward from a gap. A provider can trace past the join and then
// retrace the same segment to it. Only use a heading across a proven overlap.
function overlaps(join: Coordinate, turn: Coordinate, prior: Coordinate): boolean {
  const at = fraction(turn, prior, join);
  if (at <= 0 || at >= 1 || distance(join, prior) < 1) return false;
  return !canContinue(prior, turn, join, []) && distance(join, position([turn, prior], at)) <= 15;
}

function approach(points: readonly Coordinate[]): Coordinate | undefined {
  const join = points[0];
  let length = 0;
  for (let i = 1; i + 1 < points.length; i++) {
    length += distance(points[i - 1], points[i]);
    if (length > 250) break;
    const turn = points[i];
    const prior = points[i + 1];
    if (!overlaps(join, turn, prior)) continue;
    if (distance(join, turn) < 1 || length > distance(join, turn) * 1.05) continue;
    return prior;
  }
  return undefined;
}

export function retracedHeading(neighbours: Neighbours): Neighbours | undefined {
  const { before, after } = neighbours;
  const entry = approach(before.slice(-10).reverse());
  const exit = approach(after.slice(0, 10));
  if (!entry && !exit) return undefined;
  return {
    ...neighbours,
    before: entry ? [entry, before[before.length - 1]] : before,
    after: exit ? [after[0], exit] : after,
  };
}
