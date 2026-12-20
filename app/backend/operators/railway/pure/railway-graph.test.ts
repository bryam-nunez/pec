import { expect, test } from "vite-plus/test";
import type { Coordinate } from "../../../../interfaces/rail-path";
import { railwayGraph } from "./railway-graph";

const start: Coordinate = [1, 41];
const end: Coordinate = [1.02, 41];
const north: Coordinate = [1.01, 41.005];
const south: Coordinate = [1.01, 40.995];
const upper = [start, north, end];
const lower = [start, south, end];

test("a scheduled stop can resolve a fork, otherwise keep the fallback", () => {
  const { connect } = railwayGraph([upper, lower]);
  expect(connect(start, end, [])).toBe("ambiguous");
  expect(connect(start, end, [south])).toEqual(lower);
  expect(connect(start, end, [north, south])).toBeUndefined();
});

test("reject reversed stop order, excessive detours and distant endpoints", () => {
  const { connect } = railwayGraph([[start, north, south, end]]);
  expect(connect(start, end, [south, north])).toBeUndefined();
  expect(connect(start, end, [north, south])).toEqual([start, north, south, end]);
  expect(connect([1.1, 41], end, [])).toBeUndefined();
  expect(railwayGraph([[start, [1.01, 41.08], end]]).connect(start, end, [])).toBeUndefined();
});

test("a small split at the end of a line can reach the only onward track", () => {
  const onward: Coordinate = [1.00014, 41];
  const { connect } = railwayGraph([
    [[0.99, 41], start],
    [onward, north, end],
  ]);
  expect(connect(start, end, [])).toEqual([start, onward, north, end]);
});

test("two parallel tracks equally close to both endpoints remain ambiguous", () => {
  const parallel: Coordinate[] = [
    [1, 41.0004],
    [1.02, 41.0004],
  ];
  const { connect } = railwayGraph([[start, end], parallel]);
  expect(connect([1, 41.0002], [1.02, 41.0002], [])).toBe("ambiguous");
});

test("projecting onto the nearer bend gives a shorter connection than the outer bend", () => {
  const parallel = upper.map(([x, y]): Coordinate => [x, y + 0.0004]);
  const { connect } = railwayGraph([upper, parallel]);
  const result = connect([1, 41.0002], [1.02, 41.0002], []);
  expect(result).toContainEqual(north);
});

test("matches multiple scheduled stops inside one graph edge only in travel order", () => {
  const { connect } = railwayGraph([[start, end]]);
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
  const { connect } = railwayGraph([[start, [1.02, 41], bend, [1.68, 41], [1.7, 41]]]);
  const line = [a, [1.02, 41], bend, [1.68, 41], b];
  expect(connect(a, b, [bend])).toEqual(line);
  expect(connect(b, a, [])).toEqual(line.toReversed());
  expect(connect(start, [1.7, 41], [])).toEqual([start, [1.02, 41], bend, [1.68, 41], [1.7, 41]]);
});

test("clips a single edge at both projections without introducing a junction at a crossing", () => {
  const { connect } = railwayGraph([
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
  const { connect } = railwayGraph([
    [[0.99, 41], start],
    [onward, north, end],
  ]);
  const before: Coordinate = [0.9998, 41];
  expect(connect(before, end, [])).toEqual([before, onward, north, end]);
});

test("abstains when a long search exceeds its vertex budget", () => {
  const line = Array.from({ length: 520 }, (_, i): Coordinate => [1 + i / 1000, 41]);
  expect(railwayGraph([line]).connect(start, line[519], [])).toBe("exhausted");
});

test("parallel paths within 15 m count as one estimate even with different vertex spacing", () => {
  const shorter = [start, [1.01, 41] as Coordinate, end];
  const longer: Coordinate[] = [start, [1.004, 41.00013], [1.016, 41.00013], end];
  const { connect } = railwayGraph([longer, shorter]);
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

test("check every pair of near ties for a brief separation over 15 m", () => {
  const middle: Coordinate[] = [start, [1.01, 41], end];
  const above: Coordinate[] = [start, [1.01, 41.00009], end];
  const below: Coordinate[] = [start, [1.01, 40.99991], end];
  expect(railwayGraph([middle, above, below]).connect(start, end, [])).toBe("ambiguous");
  expect(
    railwayGraph([
      [start, end],
      [start, [1.019, 41.00014], end],
    ]).connect(start, end, []),
  ).toBe("ambiguous");
});

test("keeps the fallback if more than 32 parallel paths would need comparison", () => {
  const lines = Array.from({ length: 33 }, (_, i): Coordinate[] => [
    start,
    [1.01, 41 + i / 1000000],
    end,
  ]);
  expect(railwayGraph(lines).connect(start, end, [])).toBe("exhausted");
});

test("the detail search can follow a parallel track instead of doubling back at entry", () => {
  const parallel: Coordinate = [1, 41.00007];
  const onward: Coordinate = [1.01, 41.00007];
  const back: Coordinate = [0.997, 41];
  const { connect } = railwayGraph(
    [
      [start, back, north, end],
      [parallel, onward, end],
    ],
    "detail",
  );
  expect(
    connect(start, end, [], { before: [[0.999, 41], start], after: [end, [1.021, 41]] }),
  ).toEqual([start, parallel, onward, end]);
});

test("reject reversals at either boundary even when the path itself is straight", () => {
  const { connect } = railwayGraph([[start, end]]);
  const before = [[0.999, 41], start] as const;
  const after = [end, [1.021, 41]] as const;
  expect(connect(start, end, [], { before: [[1.001, 41], start], after })).toBeUndefined();
  expect(connect(start, end, [], { before, after: [end, [1.019, 41]] })).toBeUndefined();
  expect(connect(start, end, [end], { before, after: [end, [1.019, 41]] })).toEqual([start, end]);
});

test("an internal U-turn requires a scheduled stop at the turn", () => {
  const terminal: Coordinate = [1.012, 41];
  const line: Coordinate[] = [start, terminal, [1.008, 41.0003], [1.008, 41.003], end];
  const { connect } = railwayGraph([line]);
  expect(connect(start, end, [])).toBeUndefined();
  expect(connect(start, end, [terminal])).toEqual(line);
});

test("a branch that doubles back cannot consume the search budget beyond its turn", () => {
  const fork: Coordinate = [1.01, 41];
  const deadEnd = Array.from({ length: 520 }, (_, i): Coordinate => [1.009 - i / 100000, 41.0001]);
  const { connect } = railwayGraph([
    [start, fork, ...deadEnd],
    [fork, end],
  ]);
  expect(connect(start, end, [])).toEqual([start, fork, end]);
});

test("a disconnected tunnel at a station can hide the connected track within 80 m", () => {
  const platform: Coordinate = [1.02, 41.0006];
  const bend: Coordinate = [1.01, 41.0006];
  const lines: Coordinate[][] = [
    [start, bend, platform],
    [end, [1.03, 41]],
  ];
  const { connect } = railwayGraph(lines, "detail");
  expect(connect(start, end, [end])).toEqual([start, bend, platform, end]);
  expect(connect(start, end, [[1.03, 41]])).toBeUndefined();
  expect(connect(start, [1.02, 40.9997], [end])).toBeUndefined();
  const other: Coordinate[] = [start, [1.01, 40.9995], [1.02, 40.9995]];
  expect(railwayGraph([...lines, other], "detail").connect(start, end, [end])).toEqual([
    ...other,
    end,
  ]);
  const mirror: Coordinate[] = [start, [1.01, 40.9994], [1.02, 40.9994]];
  expect(railwayGraph([...lines, mirror], "detail").connect(start, end, [end])).toBe("ambiguous");
});

test("rank equivalent tracks by fit to the stop instead of distance alone", () => {
  const platform: Coordinate = [1.01, 41.0001];
  const serving = [start, platform, end];
  const direct = [start, end];
  for (const lines of [
    [direct, serving],
    [serving, direct],
  ]) {
    expect(railwayGraph(lines).connect(start, end, [platform])).toEqual(serving);
  }
});

test.each(["overview", "detail"] as const)(
  "rank a clear winner across separated tracks on the %s map",
  (layer) => {
    const platform: Coordinate = [1.01, 41.0008];
    const serving = [start, platform, end];
    const bypass = [start, end];
    for (const lines of [
      [serving, bypass],
      [bypass, serving],
    ]) {
      const { connect } = railwayGraph(lines, layer);
      expect(connect(start, end, [platform])).toEqual(serving);
      // Without a stop, the bypass only saves about nine metres.
      expect(connect(start, end, [])).toEqual(bypass);
    }
  },
);

test("a near tie on separate tracks survives a much weaker third alternative", () => {
  const close: Coordinate[] = [start, [1.01, 41.0004], end];
  expect(railwayGraph([upper, [start, end], close]).connect(start, end, [])).toBe("ambiguous");
});
