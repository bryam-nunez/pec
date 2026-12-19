import { Clock, Effect } from "effect";
import type { RailwayError } from "./railway-provider.ts";

const minute = 60_000;
const hour = 60 * minute;
export const policies = {
  route: { capacity: 256, freshMs: 6 * hour, maxAgeMs: 12 * hour },
  stops: { capacity: 512, freshMs: minute, maxAgeMs: 5 * minute },
};

type Policy = (typeof policies)[keyof typeof policies];
type Entry<A> = { value: A; fetchedAt: number };
export type Journey<A> = A & { stale: boolean; ageMs: number };
type Read<A> = (
  id: string,
  refresh: Effect.Effect<A, RailwayError>,
) => Effect.Effect<Journey<A>, RailwayError>;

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
    if (
      ageMs < 0 ||
      ageMs >= policy.maxAgeMs ||
      madridDay.format(now) !== madridDay.format(entry.fetchedAt)
    ) {
      entries.delete(id);
      return undefined;
    }
    return { ...entry.value, ageMs, stale: ageMs >= policy.freshMs };
  }

  return (id, refresh) =>
    Effect.gen(function* () {
      const cached = read(id, yield* Clock.currentTimeMillis);
      if (cached && !cached.stale) return cached;

      const result = yield* Effect.result(refresh);
      const now = yield* Clock.currentTimeMillis;
      if (result._tag === "Failure") {
        if (!temporary(result.failure)) entries.delete(id);
        const fallback = read(id, now);
        if (fallback) return fallback;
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
