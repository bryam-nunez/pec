import { Effect } from "effect";
import { assert, expect, test } from "vite-plus/test";
import type { Coordinate, RailPath } from "../../../../interfaces/rail-path";
import { type RailwayGraph, railwayGraph } from "../pure/railway-graph";
import { bridge, estimateLinks } from "./railway-links";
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
const load = async (): Promise<RailwayGraph> =>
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

test("a mapped bridge in the detail layer connects two dead ends without moving the sections", async () => {
  const left: Coordinate = [1.00985, 41.005];
  const right: Coordinate = [1.01015, 41.005];
  const banks = [
    [start, left],
    [right, end],
  ];
  const layers: string[] = [];
  const result = await estimateLinks(path, trip, route, async (layer) => {
    layers.push(layer);
    return layer === "overview"
      ? railwayGraph(banks)
      : railwayGraph([...banks, [left, stop, right]], "detail");
  });
  expect(result.links).toEqual([[start, left, stop, right, end]]);
  expect(layers).toEqual(["overview", "detail"]);
  expect(result.sections).toBe(path.sections);
});

test("unavailable detail leaves disconnected tracks separate", async () => {
  const disconnected = railwayGraph([
    [start, [1.00985, 41.005]],
    [[1.01015, 41.005], end],
  ]);
  const result = await estimateLinks(path, trip, route, async (layer) =>
    layer === "overview" ? disconnected : undefined,
  );
  expect(result).toBe(path);
});

test("recheck a sparse timetable gap from nearby mapped points without moving provider sections", async () => {
  const displaced: RailPath = {
    ...path,
    sections: [
      [[0.999, 41], start, [1.003, 41.004]],
      [[1.017, 41.004], end, [1.021, 41]],
    ],
  };
  const gap = [{ from: 2, to: 4 }];
  const stations = [{ at: 3, point: stop }];
  const timetable = { ...displaced, source: "timetable" } as const;
  const fixed = await bridge(timetable, stations, gap, load);
  expect(fixed.sections).toEqual(path.sections);
  expect(fixed.links).toEqual([[start, stop, end]]);
  expect(await bridge(displaced, stations, gap, load)).toBe(displaced);
  expect(await bridge(timetable, [{ at: 3, point: [1.01, 41.03] }], gap, load)).toBe(timetable);
});

test.each(["ambiguous", "exhausted"] as const)(
  "keep the fallback after an %s search with no decisive detail",
  async (reason) => {
    const layers: string[] = [];
    const result = await estimateLinks(path, trip, route, async (layer) => {
      layers.push(layer);
      return { connect: (): typeof reason => reason, nearTrack: (): boolean => true };
    });
    expect(result).toBe(path);
    expect(layers).toEqual(reason === "exhausted" ? ["overview"] : ["overview", "detail", "fine"]);
  },
);

test("a reversal at the join needs a nearby stop on the adjoining segment", async () => {
  const reversed: RailPath = { ...path, sections: [[[1.002, 41.001], start], path.sections[1]] };
  const gap = [{ from: 1, to: 3 }];
  const middle = { at: 2, point: stop };
  expect(await bridge(reversed, [middle], gap, load)).toBe(reversed);
  const arrival = { at: 0.7, point: [1.0006, 41.0003] as Coordinate };
  const result = await bridge(reversed, [arrival, middle], gap, load);
  expect(result.links).toEqual([[start, stop, end]]);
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

test("a detailed corridor resolves a provider gap when the overview branches", async () => {
  const result = await estimateLinks(path, trip, route, async (layer) =>
    layer === "overview"
      ? { connect: (): "ambiguous" => "ambiguous", nearTrack: (): boolean => true }
      : load(),
  );
  expect(result.links).toEqual([[start, stop, end]]);
});

test("align a platform offset at Chamartín and the misplaced Medina AV timetable pin", async () => {
  const departure: Coordinate = [-3.6814757, 40.4742214];
  const av: Coordinate = [-4.92353285, 41.29120589];
  const first: Coordinate = [-4.68, 41.27];
  const last: Coordinate = [-5.64899, 40.972235];
  const sections = [
    [departure, first],
    [av, last],
  ];
  const scheduledStops = ["17000", "08240", "30100"].map((stationCode) => ({
    stationCode,
    time: "21:11",
  }));
  const table = {
    ...trip.table,
    coordinates: {
      "17000": [-3.6829524, 40.4711789],
      "08240": [-4.910071, 41.317459],
      "30100": last,
    } as const,
  };
  const scheduled = {
    ...trip.scheduled,
    detail: { ...trip.scheduled.detail, stops: scheduledStops },
  };
  const geometry = [departure, first, [-4.92356, 41.29107], av, last].map(
    ([longitude, latitude]) => ({ longitude, latitude }),
  );
  const result = await estimateLinks(
    { ...path, sections },
    { ...trip, table, scheduled },
    { ...route, geometry, stops: scheduledStops },
    async () => railwayGraph([[first, av]]),
  );
  expect(result.links).toEqual([[first, av]]);
});

test("a missing normal track can use a separate narrow-gauge line through the same stops", async () => {
  const absent = railwayGraph([]);
  const result = await estimateLinks(path, trip, route, async (layer) =>
    layer === "narrow" ? load() : absent,
  );
  expect(result.links).toEqual([[start, stop, end]]);
});

test("use the provider pin only for a matching stop displaced from the route", async () => {
  const table = {
    ...trip.table,
    coordinates: { A: start, B: [1.01, 41.02] as Coordinate, C: end },
  };
  const pins = stops.map((s, i) => ({
    ...s,
    longitude: [start, stop, end][i][0],
    latitude: [start, stop, end][i][1],
  }));
  const result = await estimateLinks(path, { ...trip, table }, { ...route, stops: pins }, load);
  expect(result.links).toEqual([[start, stop, end]]);
  pins[1].stationCode = "other";
  expect(await estimateLinks(path, { ...trip, table }, { ...route, stops: pins }, load)).toBe(path);
});

test("the complete provider stop sequence must occur together on a rail trip", async () => {
  const part = { ...trip, scheduled: undefined };
  const match = async (codes: string[]): Promise<RailPath> =>
    estimateLinks(
      path,
      { ...part, table: { ...trip.table, trips: { [trip.key]: [codes] } } },
      route,
      load,
    );
  expect((await match(["X", "A", "B", "C", "Y"])).links).toEqual([[start, stop, end]]);
  expect(await match(["A", "B", "X", "C"])).toBe(path);
  expect(await match(["A", "C", "B"])).toBe(path);
});

test("another long-distance train can confirm only a complete identical route for map estimates", async () => {
  const key = "long_distance:08575";
  const match = async (other: string[], service = key): Promise<RailPath> => {
    const trips = { [service]: [["D", "E"]], "long_distance:17505": [other] };
    const reported = { key: service, scheduled: undefined, table: { ...trip.table, trips } };
    return estimateLinks(path, reported, route, load);
  };
  expect((await match(["A", "B", "C"])).links).toEqual([[start, stop, end]]);
  expect(await match(["A", "B", "C", "D"])).toBe(path);
  expect(await match(["A", "C", "B"])).toBe(path);
  expect(await match(["A", "B", "C"], "commuter:1")).toBe(path);
});

test("use the approach before a short retraced provider tail without moving the supplied track", async () => {
  const approach = [[0.996, 41], [1.001, 41], [1.0005, 41], start] as const;
  const departure = [end, [1.019, 41], [1.024, 41]] as const;
  const retraced = { ...path, sections: [approach, departure] };
  const gap = [{ from: 3, to: 5 }];
  const straight = async (): Promise<RailwayGraph> => railwayGraph([[start, end]]);
  const result = await bridge(retraced, [], gap, straight);
  expect(result.links).toEqual([[start, end]]);
  expect(result.sections).toBe(retraced.sections);
  for (const previous of [
    [[1.002, 41], [1.001, 41], start],
    [[0.996, 41], [1.001, 41.0003], start],
    [[0.996, 41], [1.006, 41], start],
  ] as const) {
    const unsupported = { ...path, sections: [previous, departure] };
    expect(await bridge(unsupported, [], gap, straight)).toBe(unsupported);
  }
  const scheduled = { ...retraced, source: "timetable" } as const;
  expect(await bridge(scheduled, [], gap, straight)).toBe(scheduled);
});

test("finer mainline tiles can distinguish near ties after the detail search", async () => {
  const ambiguous = { connect: (): "ambiguous" => "ambiguous", nearTrack: (): boolean => true };
  const result = await estimateLinks(path, trip, route, async (layer) =>
    layer === "fine" ? load() : ambiguous,
  );
  expect(result.links).toEqual([[start, stop, end]]);
  const exhausted = { ...ambiguous, connect: (): "exhausted" => "exhausted" };
  expect(
    await estimateLinks(path, trip, route, async (layer) =>
      layer === "overview" ? ambiguous : layer === "detail" ? exhausted : load(),
    ),
  ).toBe(path);
});
