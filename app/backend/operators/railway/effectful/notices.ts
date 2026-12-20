import { trenaliaReader } from "./trenalia";
import { JourneyCache } from "./cache/service.ts";
import { RailwayError } from "./provider/service.ts";
import {
  punctuality,
  summarizeHistory,
  type HistoryReport,
  type Period,
} from "../../../../interfaces/punctuality.ts";
import { Effect, Schema, type Option } from "effect";
import { notices, type Notices } from "../../../../interfaces/notices.ts";
import { railwayService as journeys, type RailwayData as Journeys } from "./railway-data.ts";
import { RequestQueue } from "./queue/service.ts";

export type RailwayData = Journeys & {
  trenalia: Effect.Success<typeof trenaliaReader>;
  history: (window: Period) => Effect.Effect<HistoryReport>;
  alerts: Effect.Effect<{ feed: Option.Option<Notices>; now: number }>;
};
export const railwayService = Effect.gen(function* () {
  const data = yield* journeys;
  const queue = yield* RequestQueue;
  const cache = yield* JourneyCache;
  const read = cache.create<HistoryReport>(
    { capacity: 3, freshMs: 900000, maxAgeMs: 900000 },
    (report) => report.status === "published",
  );
  function history(window: Period): Effect.Effect<HistoryReport> {
    const refresh = queue.lookup("chat", "punctuality", window).pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(punctuality)),
      Effect.mapError((error) =>
        error instanceof RailwayError ? error : new RailwayError({ reason: "invalid" }),
      ),
      Effect.map((data) => summarizeHistory(data, window)),
    );
    return read(window, refresh).pipe(
      Effect.catch(() => Effect.succeed({ status: "unavailable" } as const)),
    );
  }
  const lookup = queue
    .lookup("chat", "alerts", "cercanias")
    .pipe(Effect.flatMap(Schema.decodeUnknownEffect(notices)), Effect.option);
  const alerts = yield* Effect.cachedWithTTL(lookup, "20 seconds");
  return {
    ...data,
    trenalia: yield* trenaliaReader,
    history,
    alerts: Effect.all({ feed: alerts, now: queue.now }),
  };
});
