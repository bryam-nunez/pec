import type { LocalList } from "@/app/interfaces/chat-map";
import { expect, test, vi } from "vite-plus/test";
import { mapControls, type MapTarget } from "./map-commands";
import { filtered, type Filter } from "./network";
import { exampleFleet } from "./example-fleet";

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

test("choosing a Madrid station resumes the ranking and binds 15888 to R11", () => {
  const target = tab();
  target.stations = [
    { code: "18000", name: "Madrid-Atocha Cercanías", point: [-3.69, 40.41] },
    { code: "17000", name: "Madrid-Chamartín", point: [-3.68, 40.47] },
  ];
  const regional = { ...trains[0], trainCode: "15888", line: "Regional" };
  const r11 = { ...trains[1], trainCode: "15888", line: "R11" };
  target.trains = [regional, r11];
  target.visible = [regional];
  const controls = mapControls(target);
  const lists: LocalList[] = [];
  const local = {
    list: (value: LocalList): void => {
      lists.push(value);
    },
  };
  controls.showView({ place: "Madrid central station", order: "furthest", count: 1 }, local);
  expect(lists[0].items.map((item) => item.text)).toEqual([
    "Madrid-Atocha Cercanías",
    "Madrid-Chamartín",
  ]);
  const text = controls.showView(lists[0].items[0].view, local);
  expect(text).toContain("R11");
  expect(text).not.toContain(r11.id);
  const winner = lists[1].items[0];
  controls.showView(winner.view, { id: winner.id });
  expect(target.select).toHaveBeenCalledWith(r11);
  target.trains = [regional];
  expect(controls.showView(winner.view, { id: winner.id })).toContain("unavailable");
  expect(target.select).toHaveBeenCalledOnce();
});

test("editing Madrid to Barcelona replaces the area and counts only late trains", () => {
  const target = tab();
  target.stations = [{ code: "B", name: "Barcelona-Sants", point: [2.14, 41.38] }];
  const barcelona = { ...trains[0], latitude: 41.38, longitude: 2.14 };
  const late = { ...barcelona, trainCode: "12345", delayMinutes: 7 };
  target.trains = [
    { ...trains[0], delayMinutes: 4 },
    late,
    { ...barcelona, delayMinutes: 0 },
    { ...barcelona, delayMinutes: null },
  ];
  let filters: Filter[] = [];
  target.apply = (items): void => {
    filters = items;
  };
  const controls = mapControls(target);
  controls.showView({ place: "Madrid", radiusKm: 25, lateOnly: true });
  const result = controls.showView({ place: "Barcelona", radiusKm: 25, lateOnly: true });
  expect(result).toContain("1 late train within 25 km around Barcelona");
  expect(result).toContain("12345");
  expect(filtered(target.trains, filters)).toEqual([late]);
});
