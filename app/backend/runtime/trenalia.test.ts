import { Effect } from "effect";
import { expect, test } from "vite-plus/test";
import { makeRailwayData } from "./railway-services";
import { argumentsFor, discover, parseCall } from "../operators/railway/pure/trenalia";
import { summarize } from "../operators/railway/pure/trenalia-result";

const collision = { tool: "get_collision_alerts" };
test("discovery ranks local capabilities without exposing an arbitrary remote tool", () => {
  expect(discover("collision alerts")[0]?.tool).toBe(collision.tool);
  expect(discover("weather risks")[0]?.tool).toBe("get_risks");
  expect(discover("station board departures")[0]?.tool).toBe("get_station_board");
  expect(discover("train").length).toBeLessThanOrEqual(4);
  expect(argumentsFor({ tool: "unreviewed" })).toBeUndefined();
  expect(argumentsFor({ ...collision, train: "01234" })).toBeUndefined();
  expect(argumentsFor(collision)).toEqual({ lang: "en", limit: 5 });
});
test("only permitted codes and periods pass to the provider", () => {
  const tool = "get_station_board";
  expect(argumentsFor({ tool })).toBeUndefined();
  expect(argumentsFor({ tool, station: "private text" })).toBeUndefined();
  expect(argumentsFor({ tool, station: "01000", horizon: 60 })).toEqual({
    lang: "en",
    code: "01000",
    horizon: 60,
  });
  const period = { field: "days", value: "7" } as const;
  const impact = { tool: "get_incident_impact" };
  expect(parseCall({ ...impact, parameters: [period] })).toEqual({ ...impact, days: 7 });
  expect(parseCall({ ...impact, parameters: [period, period] })).toBeUndefined();
  expect(parseCall({ ...impact, parameters: [{ ...period, value: "8" }] })).toBeUndefined();
});
test("missing attribution or missing active counts cannot mean no alerts", () => {
  const report = { attribution: "Trenalia", past: [] };
  expect(summarize(collision.tool, report)).toBeUndefined();
  expect(summarize(collision.tool, { past: [], open: [] })).toBeUndefined();
  const result = summarize(collision.tool, {
    ...report,
    open: [],
    past: Array(100).fill("a".repeat(150)),
  });
  expect(result?.data).toContain('"pastCount":100');
  expect(result?.data.length).toBeLessThanOrEqual(8500);
  expect(result?.partial).toBe(true);
  expect(result?.source).toContain("Not official ADIF");
});
test("identical lookups share a queue job and cache only validated evidence", async () => {
  const calls: string[] = [];
  const service = makeRailwayData((endpoint, id) =>
    Effect.sync(() => {
      calls.push(endpoint + id);
      return { source: "Trenalia", data: "{}", partial: false };
    }),
  );
  const read = service.trenalia(collision);
  const results = await Effect.runPromise(Effect.all([read, read], { concurrency: 2 }));
  expect(results.map((r) => r.status)).toEqual(["available", "available"]);
  expect(await Effect.runPromise(read)).toMatchObject({ status: "available" });
  expect(await Effect.runPromise(service.trenalia({ ...collision, train: "123" }))).toEqual({
    status: "invalid-parameters",
  });
  expect(calls).toEqual(["trenalia" + JSON.stringify(collision)]);
});
