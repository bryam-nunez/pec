import { Effect, Option, Stream } from "effect";
import { expect, test } from "vite-plus/test";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { makeCurrentFleet } from "./current-fleet/implementations/memory";

const first = { updatedAt: "2026-12-16T22:00:00Z", trains: [] };
const latest = { updatedAt: "2026-12-16T22:00:20Z", trains: [] };

test("starts without a count and shares the latest valid snapshot with late readers", async () => {
  const fleet = Effect.runSync(makeCurrentFleet);
  expect(Effect.runSync(fleet.current)).toBeNull();
  Effect.runSync(fleet.publish(first));
  expect(Effect.runSync(fleet.current)).toEqual(first);
  Effect.runSync(fleet.publish(latest));
  await expect(Effect.runPromise(fleet.publish({ trains: [] }))).rejects.toThrow("updatedAt");

  const read = (): Promise<Option.Option<FleetSnapshot | null | "unavailable">> =>
    Effect.runPromise(Stream.runHead(fleet.changes));
  const readers = await Promise.all(Array.from({ length: 10 }, read));
  expect(readers.map(Option.getOrUndefined)).toEqual(Array(10).fill(latest));
});
