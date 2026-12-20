import { operations } from "../../operations.ts";
import { Clock, Metric, Effect } from "effect";
import type { RailwayError } from "../../provider/service.ts";
import type { Policy, Read, Journey } from "../service.ts";

type Entry<A> = { value: A; fetchedAt: number };
const madridDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" });

function temporary(error: RailwayError): boolean {
  if (error.reason === "http") return error.status === 429 || (error.status ?? 0) >= 500;
  return error.reason === "timeout" || error.reason === "network" || error.reason === "busy";
}

// Only completed lookups belong here. The queue must see every waiting passenger.
export function makeJourneyCache<A extends object>(
  policy: Policy,
  available: (value: A) => boolean,
): Read<A> {
  const entries = new Map<string, Entry<A>>();

  function read(id: string, now: number): Journey<A> | undefined {
    const entry = entries.get(id);
    if (!entry) return undefined;
    const ageMs = now - entry.fetchedAt;
    const expired = ageMs < 0 || ageMs >= policy.maxAgeMs;
    if (expired || madridDay.format(now) !== madridDay.format(entry.fetchedAt)) {
      entries.delete(id);
      return undefined;
    }
    return { ...entry.value, ageMs, stale: ageMs >= policy.freshMs };
  }

  return (id, refresh) =>
    Effect.gen(function* () {
      const cached = read(id, yield* Clock.currentTimeMillis);
      if (cached && !cached.stale) {
        yield* Metric.update(operations.hits, 1);
        return cached;
      }
      yield* Metric.update(operations.misses, 1);

      const result = yield* Effect.result(refresh);
      const now = yield* Clock.currentTimeMillis;
      if (result._tag === "Failure") {
        if (!temporary(result.failure)) entries.delete(id);
        const fallback = read(id, now);
        if (fallback) {
          yield* Metric.update(operations.stale, 1);
          return fallback;
        }
        return yield* result.failure;
      }

      entries.delete(id);
      if (available(result.success)) {
        const oldest = entries.keys().next();
        if (entries.size >= policy.capacity && !oldest.done) entries.delete(oldest.value);
        entries.set(id, { value: result.success, fetchedAt: now });
      }
      return { ...result.success, ageMs: 0, stale: false };
    });
}
