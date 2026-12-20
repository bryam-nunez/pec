import { Effect } from "effect";
import { expect, test, vi } from "vite-plus/test";
import type { TrainPosition } from "../../../../interfaces/fleet";
import { makeRailwayData } from "../../../runtime/railway-services.ts";
import { type Lookup, RailwayError } from "./provider/service";
import type { LoadTimetable } from "./timetable/service";

const commuter: TrainPosition = {
  id: "c-local",
  type: "commuter",
  trainCode: "00101",
  tripId: "local",
  originCode: "01",
  destinationCode: "03",
  nextStationCode: "02",
  observedAt: "2026-12-18T23:30:00Z",
  latitude: 40,
  longitude: -3,
  delayMinutes: 2,
  fixSource: "gps",
};

const timetable = {
  railOnly: true as const,
  date: "2026-12-19",
  stations: { "01": "First", "02": "Middle", "03": "Last", "04": "Other" },
  trips: {
    "commuter:local": [["01", "02", "03"]],
    "long_distance:00101": [
      ["01", "02", "03"],
      ["03", "02", "01"],
    ],
    "long_distance:00102": [
      ["01", "02", "03"],
      ["01", "03"],
    ],
    "long_distance:00103": [
      ["01", "02", "04", "03"],
      ["01", "04", "02", "03"],
    ],
    "long_distance:00104": [
      ["01", "02", "04", "03"],
      ["01", "02", "04", "04", "03"],
    ],
  },
};

test("a verified Madrid timetable match skips the provider for both service types", async () => {
  const request = vi.fn<Lookup>(() => Effect.succeed({ detail: null }));
  const load = vi.fn<LoadTimetable>(async () => timetable);
  const { passenger, chat } = makeRailwayData(request, load);
  const express = {
    ...commuter,
    id: "ld-00101",
    type: "long_distance",
    tripId: undefined,
  } as const;
  const local = await Effect.runPromise(passenger.itinerary(commuter));
  expect(await Effect.runPromise(chat.itinerary(express))).toEqual(local);
  expect(local).toMatchObject({
    scheduledFor: "2026-12-19",
    detail: {
      stops: [{ stationName: "First" }, { stationName: "Middle" }, { stationName: "Last" }],
    },
  });
  expect(load).toHaveBeenCalledWith("2026-12-19");
  expect(request).not.toHaveBeenCalled();
});

test.each([
  { destinationCode: "02", nextStationCode: undefined },
  { nextStationCode: "04" },
  { type: "long_distance", trainCode: "00102" },
  { type: "long_distance", trainCode: "00103" },
  { type: "long_distance", trainCode: "00104" },
] as const)("uncertain match falls through to the cached provider for %j", async (change) => {
  const request = vi.fn<Lookup>(() => Effect.succeed({ detail: null }));
  const { passenger } = makeRailwayData(request, async () => timetable);
  const result = await Effect.runPromise(passenger.itinerary({ ...commuter, ...change }));
  expect(result.detail).toBeNull();
  expect(request).toHaveBeenCalledWith("stops", "c-local");
});

test("an unresolved rail trip uses the same provider cache for passenger and chat", async () => {
  const detail = {
    trainCode: "00102",
    originCode: "01",
    destinationCode: "03",
    stops: [{ stationCode: "01" }, { stationCode: "02" }, { stationCode: "03" }],
  };
  const request = vi.fn<Lookup>(() => Effect.succeed({ detail }));
  const { passenger, chat } = makeRailwayData(request, async () => timetable);
  const uncertain = { ...commuter, type: "long_distance", trainCode: "00102" } as const;
  expect((await Effect.runPromise(passenger.itinerary(uncertain))).detail).toEqual(detail);
  expect((await Effect.runPromise(chat.itinerary(uncertain))).detail).toEqual(detail);
  const changed = { ...uncertain, nextStationCode: "04" };
  expect(await Effect.runPromise(chat.journey(changed, "stops"))).toMatchObject({
    live: changed,
    itinerary: { detail: null },
  });
  expect(request).toHaveBeenCalledTimes(1);
});

test("trim a unique rail segment and recheck when the next stop moves beyond it", async () => {
  const request = vi.fn<Lookup>(() => Effect.succeed({ detail: null }));
  const { passenger } = makeRailwayData(request, async () => timetable);
  const segment = { ...commuter, destinationCode: "02" };
  const local = await Effect.runPromise(passenger.itinerary(segment));
  expect(local.detail?.stops.map((stop) => stop.stationCode)).toEqual(["01", "02"]);
  expect(request).not.toHaveBeenCalled();
  const next = await Effect.runPromise(passenger.itinerary({ ...segment, nextStationCode: "03" }));
  expect(next.detail).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
});

test.each([
  [["01", "01", "02", "03"]],
  [["01", "02", "02", "03"]],
  [["02", "01", "03"]],
  [
    ["01", "02", "03"],
    ["01", "02", "04"],
  ],
])("ambiguous or reversed segment %j uses the rail fallback", async (...candidates) => {
  const request = vi.fn<Lookup>(() => Effect.succeed({ detail: null }));
  const { passenger } = makeRailwayData(request, async () => ({
    ...timetable,
    trips: { "commuter:local": candidates },
  }));
  await Effect.runPromise(passenger.itinerary({ ...commuter, destinationCode: "02" }));
  expect(request).toHaveBeenCalledTimes(1);
});

test("neither missing rail evidence nor an excluded service can reach the provider", async () => {
  const request = vi.fn<Lookup>(() => Effect.succeed({ detail: null }));
  const { passenger, chat } = makeRailwayData(request, async () => timetable);
  const unreadable = makeRailwayData(request, () => Promise.reject(new Error("Missing file")));
  const blocked = { detail: null, reason: "unverified-rail" };
  expect(await Effect.runPromise(passenger.itinerary({ ...commuter, tripId: "bus" }))).toEqual(
    blocked,
  );
  expect(
    await Effect.runPromise(chat.itinerary({ ...commuter, observedAt: "2026-12-19T23:30:00Z" })),
  ).toEqual(blocked);
  expect(await Effect.runPromise(unreadable.passenger.itinerary(commuter))).toEqual(blocked);
  expect(request).not.toHaveBeenCalled();
});

test("trim a leading section without changing the order of the remaining stops", async () => {
  const request = vi.fn<Lookup>(() => Effect.succeed({ detail: null }));
  const { passenger } = makeRailwayData(request, async () => timetable);
  const result = await Effect.runPromise(passenger.itinerary({ ...commuter, originCode: "02" }));
  expect(result.detail?.stops.map((stop) => stop.stationCode)).toEqual(["02", "03"]);
  expect(request).not.toHaveBeenCalled();
});

const cercedilla = {
  ...commuter,
  id: "c-1052S27644C8b",
  tripId: "1052S27644C8b",
  trainCode: "27644",
  originCode: "12006",
  nextStationCode: "12005",
  destinationCode: "70200",
  destinationName: "Guadalajara",
};

test("27644 retains its live destination while both callers use the supported commuter section", async () => {
  const live = cercedilla;
  const key = "commuter:1052S27644C8b";
  const request = vi.fn<Lookup>(() => Effect.fail(new RailwayError({ reason: "network" })));
  const api = makeRailwayData(request, async () => ({
    ...timetable,
    stations: { "12006": "Cercedilla", "12005": "Los Molinos", "17000": "Chamartín" },
    trips: { [key]: [["12006", "12005", "17000"]] },
    coordinates: { "12006": [1, 41], "12005": [1.001, 41], "17000": [1.002, 41] },
    shapes: {
      C8: [
        [1, 41],
        [1.001, 41],
        [1.002, 41],
      ],
    },
    shapeIds: { [key]: "C8" },
  }));
  for (const caller of [api.passenger, api.chat]) {
    expect(await Effect.runPromise(caller.journey(live, "stops"))).toMatchObject({
      live,
      itinerary: {
        coverage: "prefix",
        detail: {
          stops: [{ stationCode: "12006" }, { stationCode: "12005" }, { stationCode: "17000" }],
        },
      },
    });
    expect(await Effect.runPromise(caller.journey(live, "path"))).toMatchObject({
      live,
      path: {
        partial: true,
        sections: [
          [
            [1, 41],
            [1.001, 41],
            [1.002, 41],
          ],
        ],
      },
    });
  }
  expect(request).not.toHaveBeenCalled();
  const beyond = { ...live, nextStationCode: "70200" };
  expect(await Effect.runPromise(api.passenger.journey(beyond, "path"))).toEqual({
    live: beyond,
    path: null,
  });
});

test("enrichment failure and missing rail evidence preserve the current journey", async () => {
  const api = makeRailwayData(
    () => Effect.fail(new RailwayError({ reason: "network" })),
    async () => timetable,
  );
  for (const live of [
    { ...commuter, nextStationCode: "04" },
    { ...commuter, tripId: "bus" },
  ]) {
    expect(await Effect.runPromise(api.chat.journey(live, "stops"))).toMatchObject({ live });
    expect(await Effect.runPromise(api.passenger.journey(live, "path"))).toEqual({
      live,
      path: null,
    });
  }
});

test("a scheduled suffix preserves the live origin and requires distinct, unique anchors", async () => {
  const live = { ...commuter, originCode: "04" };
  const lookup = (): ReturnType<Lookup> => Effect.succeed({ detail: null });
  const { passenger } = makeRailwayData(lookup, async () => timetable);
  expect(await Effect.runPromise(passenger.journey(live, "stops"))).toMatchObject({
    live,
    itinerary: { coverage: "suffix", detail: { originCode: "01", destinationCode: "03" } },
  });
  for (const codes of [
    ["01", "02", "03", "03"],
    ["01", "02", "02", "03"],
    ["03", "02", "01"],
  ]) {
    const { chat } = makeRailwayData(lookup, async () => ({
      ...timetable,
      trips: { "commuter:local": [codes] },
    }));
    expect(await Effect.runPromise(chat.journey(live, "stops"))).toMatchObject({
      live,
      itinerary: { detail: null },
    });
  }
});
