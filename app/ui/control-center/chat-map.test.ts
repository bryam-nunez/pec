import { expect, test } from "vite-plus/test";
import { mapControls, type MapTarget } from "./map-commands";
import { filtered, type Filter } from "./network";
import { exampleFleet } from "./example-fleet";
import { layers, type Visibility } from "./use-filters";
import type { QuickView } from "@/app/interfaces/chat-map";

const trains = exampleFleet(10).trains.map((train, i) => ({
  ...train,
  id: String(i),
  delayMinutes: [-1, 0, 1, 5, 6, 15, 16, 30, 31, null][i],
  line: i % 2 ? "C2" : "C1",
  productName: i < 5 ? "AVE" : "Alvia",
  originName: "Cádiz",
  destinationName: "Sevilla",
  originCode: "01",
}));

function workspace(): {
  target: MapTarget;
  opened: string[];
  panel: NonNullable<MapTarget["panel"]>;
} {
  const opened: string[] = [];
  const panel = {
    filters: Array<Filter>(),
    visibility: { Trains: true, Stations: true, "Railway lines": true, "Station names": true },
    setVisibility: (v: Visibility): void => {
      panel.visibility = v;
    },
    resetFilters: (): void => {
      panel.filters = [];
      for (const layer of layers) panel.visibility[layer] = true;
    },
  };
  const target: MapTarget = {
    panel,
    trains,
    visible: trains,
    stations: [
      { code: "01", name: "Cádiz" },
      { code: "02", name: "Madrid Norte" },
      { code: "03", name: "Madrid Sur" },
    ],
    apply: (items): void => {
      panel.filters = items;
    },
    reset: () => undefined,
    open: (s) => opened.push(s.code),
    select: () => undefined,
  };
  return { target, opened, panel };
}

test.each<[QuickView, number[]]>([
  ["on_time", [-1, 0]],
  ["1_5", [1, 5]],
  ["6_15", [6, 15]],
  ["16_30", [16, 30]],
  ["over_30", [31]],
])("chat selects exactly the %s delay band", (view, expected) => {
  const { target, panel } = workspace();
  mapControls(target).showView(view);
  expect(filtered(trains, panel.filters).map((t) => t.delayMinutes)).toEqual(expected);
});

test("unknown delay is separate from zero and known late reports", () => {
  const { target, panel } = workspace();
  mapControls(target).showView("unknown");
  expect(filtered(trains, panel.filters).map((t) => t.delayMinutes)).toEqual([null]);
});

test("service, line and endpoint combinations use the panel predicates", () => {
  const { target, panel } = workspace();
  const { showView } = mapControls(target);
  showView({
    mode: "replace",
    items: [
      { field: "Service", value: "ave" },
      { field: "Line", value: "c1" },
      { field: "Origin", value: "cadiz" },
      { field: "Destination", value: "Sevilla" },
      { field: "Delay", value: "1_5" },
    ],
  });
  expect(filtered(trains, panel.filters).map((t) => t.id)).toEqual(["2"]);
  showView({ mode: "add", items: [{ field: "Line", value: "C2" }] });
  expect(filtered(trains, panel.filters).map((t) => t.id)).toEqual(["2", "3"]);
  showView({ mode: "remove", items: [{ field: "Line", value: "C1" }] });
  showView({ mode: "refine", items: [{ field: "Delay", value: "on_time" }] });
  expect(filtered(trains, panel.filters).map((t) => t.id)).toEqual(["1"]);
});

test("an ambiguous station leaves the whole batch unchanged", () => {
  const { target, panel, opened } = workspace();
  const { showView } = mapControls(target);
  const problem = showView({
    mode: "replace",
    items: [
      { field: "Hide", value: "Trains" },
      { field: "Line", value: "C1" },
      { field: "OpenStation", value: "Madrid" },
    ],
  });
  expect(problem).toContain("Madrid Norte");
  expect(panel.visibility.Trains).toBe(true);
  expect(panel.filters).toEqual([]);
  showView({ mode: "replace", items: [{ field: "OpenStation", value: "02" }] });
  expect(opened).toEqual(["02"]);
  showView({ mode: "replace", items: [{ field: "Station", value: "cadiz" }] });
  expect(panel.filters).toEqual([{ field: "Station", value: "01", label: "Cádiz" }]);
});

test("layers change independently from filters and reset restores both", () => {
  const { target, panel } = workspace();
  const { showView } = mapControls(target);
  showView("1_5");
  for (const value of layers) showView({ mode: "replace", items: [{ field: "Hide", value }] });
  expect(Object.values(panel.visibility)).toEqual([false, false, false, false]);
  showView({ mode: "replace", items: [{ field: "Show", value: "Station names" }] });
  expect(panel.visibility["Station names"]).toBe(true);
  expect(panel.filters).toHaveLength(1);
  showView("reset");
  expect(panel.filters).toEqual([]);
  expect(Object.values(panel.visibility)).toEqual([true, true, true, true]);
});

test("inspection uses local options without modifying filters", () => {
  const { target, panel } = workspace();
  const { showView } = mapControls(target);
  showView("on_time");
  expect(showView({ inspect: "Line" })).toContain("C1, C2");
  expect(showView({ inspect: "Active" })).toContain("On time or early");
  expect(showView({ inspect: "Layers" })).toContain("Station names");
  expect(panel.filters).toHaveLength(1);
});

test("confirmation reflects the actual replacement and excludes prior delays", () => {
  const { target } = workspace();
  const { showView } = mapControls(target);
  showView("1_5");
  expect(showView({ mode: "replace", items: [{ field: "Line", value: "C2" }] })).toBe(
    "**Active filters** · Line · C2",
  );
});

test("changing language keeps the same delay filter and translates map feedback", () => {
  const { target, panel } = workspace();
  target.language = "es";
  const chat = mapControls(target);
  expect(chat.showView("on_time")).toContain("Puntual o adelantado");
  expect(filtered(trains, panel.filters).map((t) => t.delayMinutes)).toEqual([-1, 0]);
  expect(chat.showView({ inspect: "Active" })).toContain("Filtros activos");
  target.language = "en";
  expect(chat.showView({ inspect: "Active" })).toContain("On time or early");
});
