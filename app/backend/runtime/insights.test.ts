import { Effect, Option } from "effect";
import { expect, test } from "vite-plus/test";
import { makeRailwayData } from "./railway-services";
import { published } from "../operators/intelligence/pure/notices";
import { makeCurrentFleet } from "../operators/ingestion/effectful/current-fleet/implementations/memory";
import { recent } from "../../interfaces/fleet-history";
import { searchGuide } from "../operators/intelligence/pure/guide";
import { stopRound } from "../operators/intelligence/pure/tool-budget";

test("the map implementation question retrieves technical evidence", () => {
  const hits = searchGuide("how are the maps implemented in PEC?");
  expect(hits[0].excerpt).toContain("MapLibre GL JS");
  expect(hits.some((hit) => hit.excerpt.includes("GeoJSON"))).toBe(true);
  expect(searchGuide("maps implementation")[0].source).toContain("How PEC implements maps");
});

test("Cercanías notices are queued once and only current matching notices are shown", async () => {
  let calls = 0;
  const alert = {
    informedEntity: [{ stopId: "18000" }],
    descriptionText: { translation: [{ text: "Estación Madrid" }] },
  };
  const entity = [
    { id: "1", alert },
    { id: "2", alert: { ...alert, activePeriod: [{ end: "1000" }] } },
  ];
  const service = makeRailwayData((endpoint, id) =>
    Effect.sync(() => {
      expect([endpoint, id]).toEqual(["alerts", "cercanias"]);
      calls++;
      return { header: { timestamp: "1000" }, entity };
    }),
  );
  const { feed } = await Effect.runPromise(service.alerts);
  await Effect.runPromise(service.alerts);
  expect(calls).toBe(1);
  const input = Option.getOrThrow(feed);
  expect(published(input, "estacion", 1000000)).toMatchObject({ total: 1, matching: 1 });
  expect(published(input, "18000", 1000000)).toMatchObject({ matching: 1 });
  expect(published(input, "", 1200000)).toEqual({ status: "outdated" });
  expect(published(undefined, "", 1000000)).toEqual({ status: "unavailable" });
});

test("history replaces samples, counts gaps, ages out minutes and clears on disconnect", async () => {
  const fleet = Effect.runSync(makeCurrentFleet);
  for (const time of ["10:00:00", "10:59:00", "10:59:30", "11:01:00"]) {
    await Effect.runPromise(fleet.publish({ updatedAt: "2026-12-20T" + time + "Z", trains: [] }));
  }
  const samples = Effect.runSync(fleet.history);
  expect(samples.map((s) => s.at)).toEqual(["2026-12-20T10:59:30Z", "2026-12-20T11:01:00Z"]);
  expect(recent(samples, 3, true)).toMatchObject({ missingMinutes: 1, source: "recording" });
  await Effect.runPromise(fleet.disconnect);
  expect(Effect.runSync(fleet.history)).toEqual([]);
});

test("a request can chain six different calls and stops at the seventh", () => {
  const stop = stopRound();
  for (let i = 0; i < 7; i++)
    expect(stop({ type: "tool-call", name: "find_train", params: { i } })).toBe(i === 6);
});

test("historical departures use the requested window and share cached reports", async () => {
  const summary = {
    window: "30d",
    from: "2026-11-20",
    to: "2026-12-19",
    departures: 3301873,
    daysWithData: 30,
    onTimePercent: 63.4,
    avgDelay: 4.9,
    severePercent: 13.4,
  };
  let calls = 0;
  const service = makeRailwayData((endpoint, id) =>
    Effect.sync(() => {
      calls++;
      expect(endpoint).toBe("punctuality");
      expect(id).toBe("30d");
      return {
        thresholds: { commuterMinutes: 3, longDistanceMinutes: 5 },
        generatedAt: "2026-12-20T12:00:00Z",
        windows: [summary],
      };
    }),
  );
  const answer = await Effect.runPromise(service.history("30d"));
  expect(answer).toMatchObject({ status: "published", summary });
  await Effect.runPromise(service.history("30d"));
  expect(calls).toBe(1);
});

test("a cold or malformed historical feed never reports zero delays", async () => {
  const service = makeRailwayData(() => Effect.succeed({ windows: [] }));
  expect(await Effect.runPromise(service.history("30d"))).toMatchObject({ status: "unavailable" });
});
