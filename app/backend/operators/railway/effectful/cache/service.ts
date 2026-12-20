import { Context, type Effect } from "effect";
import type { RailwayError } from "../provider/service.ts";

const minute = 60_000;
const hour = 60 * minute;
export const policies = {
  route: { capacity: 256, freshMs: 6 * hour, maxAgeMs: 12 * hour },
  stops: { capacity: 512, freshMs: minute, maxAgeMs: 5 * minute },
};

export type Policy = (typeof policies)[keyof typeof policies];

export type Journey<A> = A & { stale: boolean; ageMs: number };
export type Read<A> = (
  id: string,
  refresh: Effect.Effect<A, RailwayError>,
) => Effect.Effect<Journey<A>, RailwayError>;

export class JourneyCache extends Context.Service<
  JourneyCache,
  {
    readonly create: <A extends object>(
      policy: Policy,
      available: (value: A) => boolean,
    ) => Read<A>;
  }
>()("pec/railway/JourneyCache") {}
