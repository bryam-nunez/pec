import { expect, test } from "vite-plus/test";
import { exampleFleet } from "./example-fleet";
import { executeMapCommands, mapControls, type MapTarget } from "./map-commands";
import { filtered, runningLate } from "./network";

const trains = exampleFleet(2).trains.map((train, index) => ({
  ...train,
  id: index ? "ld-18030" : "ld-13087",
  delayMinutes: index ? 14 : 0,
}));

function tab(): { actions: string[]; target: MapTarget } {
  const actions: string[] = [];
  const target: MapTarget = {
    trains,
    visible: trains,
    stations: [{ code: "17000", name: "Madrid-Chamartín", point: [-3.68, 40.47] }],
    apply: (filters) => actions.push("filters " + filters.map((item) => item.value).join()),
    focus: (lng, lat) => actions.push("focus " + lng + "," + lat),
    select: (train) => actions.push("train " + train.id),
    open: (station) => actions.push("station " + station.code),
    reset: () => actions.push("reset"),
  };
  return { actions, target };
}

const late = { type: "setFilters", filters: [runningLate] };
const madrid = { type: "focusStation", code: "17000" };
const select = { type: "selectTrain", id: "ld-18030" };

test("a batch uses the new filters and the current tab's station and fleet", () => {
  const a = tab();
  const b = tab();
  const result = executeMapCommands({ ...a.target, visible: [] }, [late, madrid, select]);
  expect(result).toEqual({ ok: true });
  expect(a.actions).toEqual(["filters Running late", "focus -3.68,40.47", "train ld-18030"]);
  expect(b.actions).toEqual([]);
});

test.each([
  { type: "selectTrain", id: "gone" },
  { type: "selectTrain", id: "ld-13087" },
  { type: "focusStation", code: "unknown" },
  { type: "selectTrain", id: "ld-18030", latitude: 0 },
  { type: "setFilters", filters: [{ field: "Script", value: "invalid" }] },
  { type: "unregistered" },
])("reject the entire batch before moving the map for %j", (command) => {
  const { target, actions } = tab();
  expect(executeMapCommands(target, [late, madrid, command]).ok).toBe(false);
  expect(actions).toEqual([]);
});

test("search reveals a hidden train and uses its current report", () => {
  const { target, actions } = tab();
  const ui = mapControls({
    ...target,
    visible: [],
    select: (train) => {
      expect(train).toBe(trains[0]);
      target.select(train);
    },
  });
  ui.choose({ group: "Trains", train: { ...trains[0], latitude: 0 } });
  expect(actions).toEqual(["filters ", "train ld-13087"]);
  ui.reset();
  expect(actions.at(-1)).toBe("reset");
});

test("station search can open a live stop even without coordinates", () => {
  const { target, actions } = tab();
  const station = { code: "X", name: "Live stop" };
  const ui = mapControls({
    ...target,
    stations: [],
    trains: [{ ...trains[0], nextStationCode: station.code, nextStationName: station.name }],
  });
  ui.choose({ group: "Stations", station });
  expect(ui.dispatch([{ type: "focusStation", code: station.code }])).toEqual({
    ok: false,
    reason: "unavailable",
    index: 0,
  });
  expect(actions).toEqual(["station X"]);
});

test("reset before selection restores the full fleet for that batch", () => {
  const { target, actions } = tab();
  const ui = mapControls({ ...target, visible: [] });
  expect(ui.dispatch([{ type: "reset" }, { type: "selectTrain", id: "ld-13087" }])).toEqual({
    ok: true,
  });
  expect(actions).toEqual(["reset", "train ld-13087"]);
});

test("chat replaces the prior view and excludes unknown delays from on-time trains", () => {
  const { target } = tab();
  const fleet = [
    ...trains,
    { ...trains[0], id: "early", delayMinutes: -2 },
    { ...trains[0], id: "unknown", delayMinutes: null },
  ];
  const seen: string[][] = [];
  const ui = mapControls({
    ...target,
    trains: fleet,
    apply: (filters) => seen.push(filtered(fleet, filters).map((t) => t.id)),
  });
  ui.showView("late");
  ui.showView("on_time");
  ui.showView("all");
  expect(seen).toEqual([["ld-18030"], ["ld-13087", "early"], fleet.map((t) => t.id)]);
});
