import { expect, test } from "vite-plus/test";
import type { Coordinate } from "../../interfaces/rail-path";
import { railwayGraph } from "./railway-graph";

const start: Coordinate = [1, 41];
const end: Coordinate = [1.02, 41];
const north: Coordinate = [1.01, 41.005];
const south: Coordinate = [1.01, 40.995];
const upper = [start, north, end];
const lower = [start, south, end];

test("a scheduled stop can resolve a fork, otherwise keep the fallback", () => {
  const connect = railwayGraph([upper, lower]);
  expect(connect(start, end, [])).toBeUndefined();
  expect(connect(start, end, [south])).toEqual(lower);
  expect(connect(start, end, [north, south])).toBeUndefined();
});

test("reject reversed stop order, excessive detours and distant endpoints", () => {
  const connect = railwayGraph([[start, north, south, end]]);
  expect(connect(start, end, [south, north])).toBeUndefined();
  expect(connect(start, end, [north, south])).toEqual([start, north, south, end]);
  expect(connect([1.1, 41], end, [])).toBeUndefined();
  expect(railwayGraph([[start, [1.01, 41.08], end]])(start, end, [])).toBeUndefined();
});

test("a small split at the end of a line can reach the only onward track", () => {
  const onward: Coordinate = [1.00014, 41];
  const connect = railwayGraph([
    [[0.99, 41], start],
    [onward, north, end],
  ]);
  expect(connect(start, end, [])).toEqual([start, onward, north, end]);
});

test("two parallel tracks equally close to both endpoints remain ambiguous", () => {
  const parallel = upper.map(([x, y]): Coordinate => [x, y + 0.0004]);
  const connect = railwayGraph([upper, parallel]);
  expect(connect([1, 41.0002], [1.02, 41.0002], [])).toBeUndefined();
});

test("matches multiple scheduled stops inside one graph edge only in travel order", () => {
  const connect = railwayGraph([[start, end]]);
  const first: Coordinate = [1.006, 41];
  const last: Coordinate = [1.014, 41];
  expect(connect(start, end, [first, last])).toEqual([start, end]);
  expect(connect(start, end, [last, first])).toBeUndefined();
  expect(connect(start, end, [[1.01, 41.01]])).toBeUndefined();
});

test("follows a unique long corridor from inside sparse edges in either direction", () => {
  const bend: Coordinate = [1.35, 41.05];
  const a: Coordinate = [1.01, 41];
  const b: Coordinate = [1.69, 41];
  const connect = railwayGraph([[start, [1.02, 41], bend, [1.68, 41], [1.7, 41]]]);
  const line = [a, [1.02, 41], bend, [1.68, 41], b];
  expect(connect(a, b, [bend])).toEqual(line);
  expect(connect(b, a, [])).toEqual(line.toReversed());
  expect(connect(start, [1.7, 41], [])).toEqual([start, [1.02, 41], bend, [1.68, 41], [1.7, 41]]);
});

test("clips a single edge at both projections without introducing a junction at a crossing", () => {
  const connect = railwayGraph([
    [start, end],
    [
      [1.01, 40.99],
      [1.01, 41.01],
    ],
  ]);
  expect(connect([1.005, 41], [1.015, 41], [])).toEqual([
    [1.005, 41],
    [1.015, 41],
  ]);
  expect(connect([1.005, 41], [1.01, 41.005], [])).toBeUndefined();
  expect(connect([1.005, 41.002], end, [])).toBeUndefined();
});

test("keeps a nearby station split reachable when the projection is just before it", () => {
  const onward: Coordinate = [1.00014, 41];
  const connect = railwayGraph([
    [[0.99, 41], start],
    [onward, north, end],
  ]);
  const before: Coordinate = [0.9998, 41];
  expect(connect(before, end, [])).toEqual([before, onward, north, end]);
});

test("abstains when a long search exceeds its vertex budget", () => {
  const line = Array.from({ length: 520 }, (_, i): Coordinate => [1 + i / 1000, 41]);
  expect(railwayGraph([line])(start, line[519], [])).toBeUndefined();
});

test("parallel paths within 15 m count as one estimate even with different vertex spacing", () => {
  const shorter = [start, [1.01, 41] as Coordinate, end];
  const longer: Coordinate[] = [start, [1.004, 41.00013], [1.016, 41.00013], end];
  const connect = railwayGraph([longer, shorter]);
  expect(
    connect(start, end, [
      [1.006, 41],
      [1.014, 41],
    ]),
  ).toEqual(shorter);
  expect(
    connect(start, end, [
      [1.014, 41],
      [1.006, 41],
    ]),
  ).toBeUndefined();
});

test("rejects a brief separation over 15 m and checks every pair, not just the first path", () => {
  const middle: Coordinate[] = [start, [1.01, 41], end];
  const above: Coordinate[] = [start, [1.01, 41.00009], end];
  const below: Coordinate[] = [start, [1.01, 40.99991], end];
  expect(railwayGraph([middle, above, below])(start, end, [])).toBeUndefined();
  expect(
    railwayGraph([
      [start, end],
      [start, [1.019, 41.00014], end],
    ])(start, end, []),
  ).toBeUndefined();
});

test("keeps the fallback if more than 32 parallel paths would need comparison", () => {
  const lines = Array.from({ length: 33 }, (_, i): Coordinate[] => [
    start,
    [1.01, 41 + i / 1000000],
    end,
  ]);
  expect(railwayGraph(lines)(start, end, [])).toBeUndefined();
});
