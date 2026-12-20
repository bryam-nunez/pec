import { McpClient } from "effect/ai";
import {
  requestTrenalia,
  transport,
  client,
  failure,
} from "../operators/railway/effectful/provider/implementations/trenalia";
import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { JourneyReader } from "../operators/railway/effectful/journey-reader";
import { readJourney } from "../pipelines/read-journey";
import { currentFleet } from "./fleet";
import type { Journey, JourneyView } from "../../interfaces/journey";
import { makeRailwayData } from "./railway-services";
import { requestRailway } from "../operators/railway/effectful/provider/implementations/http";

const mcp = Layer.effect(McpClient.McpClient, Effect.mapError(client, failure)).pipe(
  Layer.provide(Layer.effect(McpClient.Transport, Effect.mapError(transport, failure))),
);
// Server consumers share this instance. A new queue per caller would multiply the budget.
const service = makeRailwayData((endpoint, id) =>
  endpoint === "trenalia"
    ? requestTrenalia(id).pipe(
        Effect.provide(mcp),
        Effect.provide(FetchHttpClient.layer),
        Effect.provideService(FetchHttpClient.Fetch, fetch),
        Effect.provideService(FetchHttpClient.RequestInit, {
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
        }),
      )
    : Effect.provide(requestRailway(endpoint, id), FetchHttpClient.layer),
);
export const railwayData = {
  passenger: { journey: service.passenger.journey },
  chat: {
    trenalia: service.trenalia,
    history: service.history,
    alerts: service.alerts,
    journey: service.chat.journey,
  },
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
