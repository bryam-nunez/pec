import { Context, type Effect, type Schema, type Stream } from "effect";
import type { FleetSnapshot } from "../../../../../interfaces/fleet";

import type { Minute } from "../../../../../interfaces/fleet-history";
export type Report = FleetSnapshot | null | "unavailable";

export type CurrentFleet = {
  history: Effect.Effect<readonly Minute[]>;
  current: Effect.Effect<FleetSnapshot | null>;
  changes: Stream.Stream<Report>;
  disconnect: Effect.Effect<void>;
  publish: (input: unknown) => Effect.Effect<void, Schema.SchemaError>;
};

export class FleetStore extends Context.Service<FleetStore, CurrentFleet>()(
  "pec/ingestion/FleetStore",
) {}
