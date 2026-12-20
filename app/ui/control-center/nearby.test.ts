import { expect, test, vi } from "vite-plus/test";
import { mapControls, type MapTarget } from "./map-commands";
import { filtered, type Filter } from "./network";
import { exampleFleet } from "./example-fleet";
import { initial, record, percentile } from "./activity-summary";

const trains = exampleFleet(2).trains.map((train, i) => ({
  ...train,
  trainCode: "05668",
  latitude: i ? 42 : 40.41,
  longitude: -3.69,
  destinationName: "Madrid",
}));
function tab(): MapTarget {
  return {
    trains,
    visible: trains,
    stations: [],
    apply: vi.fn<NonNullable<MapTarget["apply"]>>(),
    fitArea: vi.fn<NonNullable<MapTarget["fitArea"]>>(),
    open: vi.fn<NonNullable<MapTarget["open"]>>(),
    select: vi.fn<NonNullable<MapTarget["select"]>>(),
    reset: vi.fn<NonNullable<MapTarget["reset"]>>(),
  };
}
test("near Madrid uses live coordinates, independent of destination or other tabs", () => {
  const target = tab(),
    other = tab();
  let filters: Filter[] = [];
  target.apply = (items): void => {
    filters = items;
  };
  const answer = mapControls(target).showView({ place: "Madrid", radiusKm: 25 });
  expect(answer).toContain("25 km around Madrid");
  expect(filtered(trains, filters)).toEqual([trains[0]]);
  expect(filtered([{ ...trains[0], latitude: 42 }], filters)).toEqual([]);
  expect(target.fitArea).toHaveBeenCalledOnce();
  expect(other.fitArea).not.toHaveBeenCalled();
});
test("missing positions and ambiguous station names leave the map alone", () => {
  const target = tab();
  target.stations = [
    { code: "A", name: "North", point: [0, 40] },
    { code: "B", name: "North", point: [0, 44] },
  ];
  expect(mapControls(target).showView({ place: "North", radiusKm: 5 })).toContain("Which station");
  target.available = false;
  expect(mapControls(target).showView({ place: "Madrid", radiusKm: 25 })).toContain("unavailable");
  expect(target.apply).not.toHaveBeenCalled();
});
test("select a unique public number after narrowing the map", () => {
  const target = tab();
  const controls = mapControls(target);
  expect(controls.showView({ trainCode: "5668" })).toContain("unavailable");
  expect(controls.showView({ trainCode: "05668" })).toContain("Several");
  expect(target.select).not.toHaveBeenCalled();
  target.visible = [trains[1]];
  controls.showView({ trainCode: "05668" });
  expect(target.select).toHaveBeenCalledWith(trains[1]);
});
test("activity retains the last 50 durations and counts missing usage separately", () => {
  let stats = initial;
  for (let elapsed = 1; elapsed <= 51; elapsed++)
    stats = record(stats, {
      elapsed,
      failed: elapsed === 1,
      cancelled: elapsed === 2,
      tokens: elapsed === 3 ? 5 : null,
    });
  expect(stats).toMatchObject({ requests: 51, errors: 1, cancelled: 1, reported: 1, tokens: 5 });
  expect(stats.timings).toHaveLength(50);
  expect(percentile(stats.timings, 0.95)).toBe(49);
});
test("furthest uses all positions even beyond 100 km and does not change the active view", () => {
  const target = tab();
  target.trains = [trains[0], { ...trains[1], trainCode: "75260" }];
  target.visible = [trains[0]];
  const controls = mapControls(target);
  const answer = controls.showView({ place: "Madrid", order: "furthest", count: 1 });
  expect(answer).toContain("75260");
  expect(answer).not.toContain("05668");
  expect(controls.showView({ place: "Madrid", order: "nearest", count: 1 })).toContain("05668");
  expect(target.apply).not.toHaveBeenCalled();
  expect(target.fitArea).not.toHaveBeenCalled();
  controls.showView({ trainCode: "75260" });
  expect(target.select).toHaveBeenCalledWith(target.trains[1]);
  expect(target.apply).toHaveBeenCalledWith([]);
});
