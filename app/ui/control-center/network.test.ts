import { expect, test } from "vite-plus/test";
import {
  delayCounts,
  runningLate,
  band,
  filtered,
  matchingStops,
  search,
  toggle,
  type Filter,
} from "./network";
import { exampleFleet } from "./example-fleet";

const trains = exampleFleet(3).trains.map((train, i) => ({
  ...train,
  line: ["C1", "C2", "C3"][i],
  productName: "Cercanías",
  destinationName: "Málaga",
  delayMinutes: [0, 12, null][i],
}));

test("each delay maps to the same category on the map and in filters", () => {
  expect([-3, 0, 1, 5, 6, 15, 16, 30, 31, null].map(band)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 5]);
});

test("combine fields while accepting multiple options in one field", () => {
  const filters: Filter[] = [
    { field: "Line", value: "C2" },
    { field: "Line", value: "C3" },
    { field: "Delay", value: "Unknown" },
  ];
  expect(filtered(trains, filters)).toEqual([trains[2]]);
  expect(filtered(trains, toggle(filters, filters[2]))).toEqual(trains.slice(1));
});

test("local search ignores accents, tolerates a typo and groups matching journeys", () => {
  const stations = [{ name: "Madrid-Chamartín", code: "17000" }];
  for (const query of ["chamartn", "chamatrin", "CHAMARTIN", "17000"]) {
    expect(search(query, stations, trains)[0]).toEqual({ group: "Stations", station: stations[0] });
  }
  expect(search("c2 malaga", stations, trains)).toContainEqual({
    group: "Trains",
    train: trains[1],
  });
  expect(search("malag", stations, trains).at(-1)?.group).toBe("Destinations");
  expect(search("cercanias", stations, trains).at(-1)?.group).toBe("Services");
  expect(search("C1", stations, trains).at(-1)?.group).toBe("Lines");
});

test("late toggle preserves advanced filters including selected delay bands", () => {
  const filters: Filter[] = [
    { field: "Service", value: "Cercanías" },
    { field: "Delay", value: "6–15 min" },
    { field: "Delay", value: "Unknown" },
  ];
  const active = toggle(filters, runningLate);
  expect(filtered(trains, active)).toEqual([trains[1]]);
  expect(toggle(active, runningLate)).toEqual(filters);
  expect(filtered(trains, toggle(active, runningLate))).toEqual(trains.slice(1));
});

test("station filters combine direct reports and scheduled matches without relaxing line filters", () => {
  const fleet = [
    { ...trains[0], nextStationCode: "17000" },
    { ...trains[1], destinationCode: "17000" },
    trains[2],
  ];
  const station: Filter = { field: "Station", value: "17000", label: "Chamartín" };
  expect(filtered(fleet, [station])).toEqual(fleet.slice(0, 2));
  const matches = new Set([trains[2].id]);
  expect(filtered(fleet, [station, { field: "Line", value: "C3" }], matches)).toEqual([trains[2]]);
  expect(filtered(fleet, [station, { field: "Station", value: "other" }])).toEqual(
    fleet.slice(0, 2),
  );
});

test("an exact train number beats a fuzzy station code without losing the station", () => {
  const train = { ...trains[0], trainCode: "18014" };
  const station = { code: "18015", name: "Near match" };
  expect(search("18014", [station], [train])).toEqual([
    { group: "Trains", train },
    { group: "Stations", station },
  ]);
});

test("Train stops matches a station even when a train has the exact number", () => {
  const station = { code: "17000", name: "Madrid-Chamartín" };
  const live = [
    {
      ...trains[0],
      trainCode: "17000",
      nextStationCode: station.code,
      nextStationName: station.name,
    },
  ];
  expect(matchingStops("17000", [station], live)).toEqual([station]);
  expect(matchingStops("chamartn", [], live)).toEqual([station]);
  expect(matchingStops("", [station], live)).toEqual([]);
});

test("the delay bar counts other available bands while respecting the service filter", () => {
  const fleet = [...trains, { ...trains[0], productName: "Alvia", delayMinutes: 45 }];
  const choices: Filter[] = [
    { field: "Service", value: "Cercanías" },
    { field: "Delay", value: "6–15 min" },
  ];
  expect(delayCounts(fleet, choices)).toEqual([1, 0, 1, 0, 0, 1]);
  expect(delayCounts(fleet, [])).toEqual([1, 0, 1, 0, 1, 1]);
});
