import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { JourneyReader } from "../operators/railway/effectful/journey-reader";
import { readJourney } from "../pipelines/read-journey";
import { currentFleet } from "./fleet";
import type { Journey, JourneyView } from "../../interfaces/journey";
import { makeRailwayData } from "./railway-services";
import { requestRailway } from "../operators/railway/effectful/provider/implementations/http";

// Server consumers share this instance. A new queue per caller would multiply the budget.
const service = makeRailwayData((endpoint, id) =>
  Effect.provide(requestRailway(endpoint, id), FetchHttpClient.layer),
);
export const railwayData = {
  passenger: { journey: service.passenger.journey },
  chat: { history: service.history, alerts: service.alerts, journey: service.chat.journey },
};

export function passengerJourney(
  id: string,
  view: JourneyView,
  signal: AbortSignal,
): Promise<Journey | undefined> {
  const reader = Layer.succeed(JourneyReader, {
    current: currentFleet.current,
    journey: railwayData.passenger.journey,
  });
  return Effect.runPromise(Effect.provide(readJourney({ id, view }), reader), { signal });
}
