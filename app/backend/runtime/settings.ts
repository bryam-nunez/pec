import { Effect, Layer } from "effect";
import { environment } from "../operators/ingestion/effectful/settings/implementations/environment";
import { FleetSettings } from "../operators/ingestion/effectful/settings/service";

const settings = Layer.effect(FleetSettings, environment);
export const { recording, serving, skipFleet } = Effect.runSync(
  Effect.provide(FleetSettings, settings),
);
