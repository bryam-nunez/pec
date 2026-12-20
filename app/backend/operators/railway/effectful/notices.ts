import { Effect, Schema, type Option } from "effect";
import { notices, type Notices } from "../../../../interfaces/notices.ts";
import { railwayService as journeys, type RailwayData as Journeys } from "./railway-data.ts";
import { RequestQueue } from "./queue/service.ts";

export type RailwayData = Journeys & {
  alerts: Effect.Effect<{ feed: Option.Option<Notices>; now: number }>;
};
export const railwayService = Effect.gen(function* () {
  const data = yield* journeys;
  const queue = yield* RequestQueue;
  const lookup = queue
    .lookup("chat", "alerts", "cercanias")
    .pipe(Effect.flatMap(Schema.decodeUnknownEffect(notices)), Effect.option);
  const alerts = yield* Effect.cachedWithTTL(lookup, "20 seconds");
  return { ...data, alerts: Effect.all({ feed: alerts, now: queue.now }) };
});
