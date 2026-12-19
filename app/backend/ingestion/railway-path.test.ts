import { Effect } from "effect";
import { expect, test, vi } from "vite-plus/test";
import type { TrainPosition } from "../../interfaces/fleet";
import { makeRailwayData } from "./railway-data";
import type { Lookup } from "./railway-provider";

const train: TrainPosition = {
  id: "c-local",
  trainCode: "01",
  type: "commuter",
  tripId: "local",
  originCode: "A",
  destinationCode: "C",
  nextStationCode: "B",
  latitude: 40,
  longitude: -3,
  observedAt: "2026-12-19T13:00:00Z",
  delayMinutes: 0,
  fixSource: "gps",
};
const table = {
  railOnly: true as const,
  date: "2026-12-19",
  stations: { A: "First", B: "Middle", C: "Last" },
  trips: { "commuter:local": [["A", "B", "C"]] },
};
const points = [-3, -2.999, -2.998, -2.997, -2.996].map((longitude) => ({
  longitude,
  latitude: 40,
}));
const route = {
  trainId: train.id,
  geometry: points,
  stops: ["A", "B", "C"].map((stationCode) => ({ stationCode, time: "14:00" })),
};
test("a full rail range produces one continuous line", async () => {
  const { passenger } = makeRailwayData(
    () => Effect.succeed({ ...route, railSections: [[0, 5]] }),
    async () => table,
  );
  const path = await Effect.runPromise(passenger.path(train));
  expect(path?.partial).toBe(false);
  expect(path?.sections[0]).toHaveLength(5);
});
test("a gap remains empty and the end index is exclusive", async () => {
  const { passenger } = makeRailwayData(
    () =>
      Effect.succeed({
        ...route,
        railSections: [
          [0, 2],
          [3, 5],
        ],
      }),
    async () => table,
  );
  const path = await Effect.runPromise(passenger.path(train));
  expect(path?.partial).toBe(true);
  expect(path?.sections).toEqual([
    [
      [-3, 40],
      [-2.999, 40],
    ],
    [
      [-2.997, 40],
      [-2.996, 40],
    ],
  ]);
});
test.each([
  {},
  { railSections: [] },
  {
    railSections: [
      [0, 4],
      [2, 5],
    ],
  },
  { railSections: [[0, 5]], stops: route.stops.toReversed() },
])("hide unverified geometry %j", async (change) => {
  const { passenger } = makeRailwayData(
    () => Effect.succeed({ ...route, ...change }),
    async () => table,
  );
  expect(await Effect.runPromise(passenger.path(train))).toBeNull();
});
test("a reversed local shape clips to the stations and an excluded train makes no request", async () => {
  const lookup = vi.fn<Lookup>(() => Effect.succeed(null));
  const { passenger } = makeRailwayData(lookup, async () => ({
    ...table,
    shapeIds: { "commuter:local": "line" },
    shapes: {
      line: [
        [-2.995, 40],
        [-2.996, 40],
        [-2.998, 40],
        [-3, 40],
        [-3.001, 40],
      ],
    },
    coordinates: { A: [-3, 40], B: [-2.998, 40], C: [-2.996, 40] },
  }));
  expect((await Effect.runPromise(passenger.path(train)))?.sections).toEqual([
    [
      [-3, 40],
      [-2.998, 40],
      [-2.996, 40],
    ],
  ]);
  expect(await Effect.runPromise(passenger.path({ ...train, tripId: "bus" }))).toBeNull();
  expect(lookup).not.toHaveBeenCalled();
});
