import { Effect } from "effect";
import { expect, test } from "vite-plus/test";
import { readOperations } from "../operators/railway/effectful/operations";
import { makeRailwayData } from "./railway-services";
test("measure one provider call and one cache hit without storing the train ID", async () => {
  const service = makeRailwayData((_, id) =>
    Effect.succeed({ trainId: id, stops: [], geometry: [] }),
  );
  const before = Effect.runSync(readOperations);
  await Effect.runPromise(service.chat.route("private-train"));
  await Effect.runPromise(service.passenger.route("private-train"));
  const after = Effect.runSync(readOperations);
  expect(after.jobs).toBe(0);
  expect(after.requests - before.requests).toBe(1);
  expect(after.hits - before.hits).toBe(1);
  expect(after.misses - before.misses).toBe(1);
  expect(after.providerMs).not.toBeNull();
  expect(after.waitMs).not.toBeNull();
  expect(JSON.stringify(after)).not.toContain("private-train");
});
