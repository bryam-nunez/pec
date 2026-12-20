import { Context, Data, type Effect } from "effect";
export type Endpoint = "trenalia" | "punctuality" | "alerts" | "route" | "stops";
export type Lookup = (endpoint: Endpoint, id: string) => Effect.Effect<unknown, RailwayError>;

export class RailwayError extends Data.TaggedError("RailwayError")<{
  reason: "busy" | "timeout" | "invalid" | "network" | "http";
  status?: number;
  retryAfterMs?: number;
}> {}

export class RailwayProvider extends Context.Service<
  RailwayProvider,
  { readonly request: Lookup }
>()("pec/railway/RailwayProvider") {}
