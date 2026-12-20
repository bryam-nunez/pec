import { Effect } from "effect";
import { expect, test, vi } from "vite-plus/test";
import type { TrainPosition } from "../../../../interfaces/fleet";
import { makeRailwayData } from "../../../runtime/railway-services.ts";
import type { Lookup } from "./provider/service";

// Exercise the real layer reader without depending on a locally installed Spain map.
vi.mock("node:fs/promises", async (original) => ({
  ...(await original<typeof import("node:fs/promises")>()),
  readFile: async (file: string): Promise<string> =>
    JSON.stringify({
      type: "MultiLineString",
      coordinates:
        file === "maps/railways-detail.geojson"
          ? [
              [
                [1, 41],
                [1.03, 41.0001],
                [1.04, 41],
              ],
            ]
          : [],
    }),
}));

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

test("keeps the two dense runs around consecutive sparse edges and clips the ends", async () => {
  const lookup = vi.fn<Lookup>(() => Effect.succeed(null));
  const { passenger } = makeRailwayData(lookup, async () => ({
    ...table,
    shapeIds: { "commuter:local": "line" },
    shapes: {
      line: [
        [1.044, 41],
        [1.04, 41],
        [1.02, 41],
        [1, 41],
        [0.996, 41],
      ],
    },
    coordinates: { A: [0.998, 41], B: [1.03, 41.0001], C: [1.042, 41] },
  }));
  const path = await Effect.runPromise(passenger.path(train));
  expect(path).toMatchObject({
    source: "timetable",
    partial: true,
    links: [
      [
        [1, 41],
        [1.03, 41.0001],
        [1.04, 41],
      ],
    ],
    sections: [
      [
        [0.998, 41],
        [1, 41],
      ],
      [
        [1.04, 41],
        [1.042, 41],
      ],
    ],
  });
  expect(lookup).not.toHaveBeenCalled();
});

test("keeps a sparse leading edge blank even when clipping leaves less than a kilometre", async () => {
  const lookup = vi.fn<Lookup>(() => Effect.succeed(null));
  const { passenger } = makeRailwayData(lookup, async () => ({
    ...table,
    shapeIds: { "commuter:local": "line" },
    shapes: {
      line: [
        [1, 41],
        [1.02, 41],
        [1.025, 41],
      ],
    },
    coordinates: { A: [1.019, 41], B: [1.02, 41], C: [1.025, 41] },
  }));
  expect(await Effect.runPromise(passenger.path(train))).toEqual({
    source: "timetable",
    partial: true,
    sections: [
      [
        [1.02, 41],
        [1.025, 41],
      ],
    ],
  });
  expect(lookup).not.toHaveBeenCalled();
});

test("uses the provider when the timetable contains no usable edge", async () => {
  const lookup = vi.fn<Lookup>(() => Effect.succeed({ ...route, railSections: [[0, 5]] }));
  const { passenger } = makeRailwayData(lookup, async () => ({
    ...table,
    shapeIds: { "commuter:local": "line" },
    shapes: {
      line: [
        [1, 41],
        [1.04, 41],
      ],
    },
    coordinates: { A: [1, 41], B: [1.02, 41], C: [1.04, 41] },
  }));
  expect((await Effect.runPromise(passenger.path(train)))?.source).toBe("provider");
  expect(lookup).toHaveBeenCalledTimes(1);
});
