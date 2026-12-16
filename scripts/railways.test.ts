import { expect, test } from "vite-plus/test";
import { Overview } from "./railways.ts";

const tile = { x: 1000, y: 780, extent: 4096 };

test("buffered lines from adjacent tiles meet at one endpoint despite rounding", () => {
  const overview = new Overview();
  overview.add(
    [
      [4000, 100],
      [4100, 100],
    ],
    tile,
  );
  overview.add(
    [
      [-5, 101],
      [100, 101],
    ],
    { ...tile, x: tile.x + 1 },
  );
  expect(overview.lines).toHaveLength(2);
  expect(overview.lines[0].at(-1)).toEqual(overview.lines[1][0]);
});

test("reversed duplicate segments do not erase the next new segment", () => {
  const overview = new Overview();
  overview.add(
    [
      [100, 100],
      [200, 200],
    ],
    tile,
  );
  overview.add(
    [
      [200, 200],
      [100, 100],
      [50, 50],
    ],
    tile,
  );
  expect(overview.lines.map((line) => line.length)).toEqual([2, 2]);
  expect(overview.lines[1][0]).toEqual(overview.lines[0][0]);
});

test("tracks exclusively in the buffer and zero-length fragments are discarded", () => {
  const overview = new Overview();
  overview.add(
    [
      [-10, 4],
      [-1, 4],
    ],
    tile,
  );
  overview.add(
    [
      [10, 10],
      [10, 10],
    ],
    tile,
  );
  expect(overview.lines).toHaveLength(0);
});
