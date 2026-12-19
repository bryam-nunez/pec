import { Effect } from "effect";
import { assert, expect, test } from "vite-plus/test";
import type { Coordinate, RailPath } from "../../interfaces/rail-path";
import { type Connect, railwayGraph } from "./railway-graph";
import { estimateLinks } from "./railway-links";
import { railTrip } from "./timetable";

const start: Coordinate = [1, 41];
const stop: Coordinate = [1.01, 41.005];
const end: Coordinate = [1.02, 41];
const path: RailPath = {
  partial: true,
  source: "provider",
  sections: [
    [[0.999, 41], start],
    [end, [1.021, 41]],
  ],
};
const stops = ["A", "B", "C"].map((stationCode) => ({ stationCode, time: "10:00" }));
const trip = {
  key: "commuter:1",
  scheduled: {
    scheduledFor: "2026-12-19",
    detail: { trainCode: "1", originCode: "A", destinationCode: "C", stops },
  },
  table: {
    railOnly: true as const,
    date: "2026-12-19",
    trips: {},
    stations: {},
    coordinates: { A: start, B: stop, C: end },
  },
};
const route = {
  stale: false,
  ageMs: 0,
  trainId: "c-1",
  stops,
  geometry: [...path.sections[0], stop, ...path.sections[1]].map(([longitude, latitude]) => ({
    longitude,
    latitude,
  })),
  railSections: [
    [0, 2],
    [3, 5],
  ] as const,
};
const load = async (): Promise<Connect> =>
  railwayGraph([
    [start, stop, end],
    [start, [1.01, 40.995], end],
  ]);

test("only the branch serving the scheduled intermediate stop becomes an estimate", async () => {
  const result = await estimateLinks(path, trip, route, load);
  expect(result.links).toEqual([[start, stop, end]]);
  expect(result.sections).toEqual(path.sections);
  expect(result.partial).toBe(true);
});

test("duplicate timetable rows for 00192 still constrain the gap to the stopping branch", async () => {
  const train = {
    id: "ld-00192",
    type: "long_distance",
    trainCode: "00192",
    originCode: "A",
    nextStationCode: "B",
    destinationCode: "C",
    observedAt: "2026-12-19T18:07:32Z",
    longitude: 1,
    latitude: 41,
    delayMinutes: 7,
    fixSource: "gps",
  } as const;
  const resolved = await Effect.runPromise(
    railTrip(train, async () => ({
      ...trip.table,
      stations: { A: "First", B: "Middle", C: "Last" },
      trips: {
        "long_distance:00192": [
          ["A", "B", "C"],
          ["A", "B", "C"],
        ],
      },
    })),
  );
  assert.isDefined(resolved);
  const result = await estimateLinks(path, resolved, { ...route, trainId: train.id }, load);
  expect(result.links).toEqual([[start, stop, end]]);
});

test("missing map, unverified schedule or reversed stop order preserves straight fallback", async () => {
  expect(await estimateLinks(path, trip, route, async () => undefined)).toBe(path);
  expect(await estimateLinks(path, { ...trip, scheduled: undefined }, route, load)).toBe(path);
  const table = { ...trip.table, coordinates: { A: end, B: stop, C: start } };
  expect(await estimateLinks(path, { ...trip, table }, route, load)).toBe(path);
});
