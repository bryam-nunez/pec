import { Effect } from "effect";

export const environment = Effect.sync(() => ({
  recording: process.env.PEC_FLEET_RECORDING,
  serving: process.env.PEC_SERVE === "1",
  skipFleet: Boolean(process.env.VITEST) || process.env.VINEXT_PRERENDER === "1",
}));
