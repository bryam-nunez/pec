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
