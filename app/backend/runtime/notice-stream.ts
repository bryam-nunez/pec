import { Context, Effect, Option, Scope, Stream } from "effect";
import type { Notices, NoticeReport } from "../../interfaces/notices";
import { published } from "../operators/intelligence/pure/notices";
import { noticeBoard } from "../operators/railway/pure/notice-board";
import { loadTimetable } from "./railway-files";
import { metrics } from "./monitoring";
import { railwayData } from "./railway";
import { recording } from "./settings";

import { AlertClock } from "../operators/railway/effectful/alert-clock/service";
import { alertClock } from "../operators/railway/effectful/alert-clock/implementations/live";
const clock = Effect.runSync(Effect.provideService(AlertClock, AlertClock, alertClock));
type Snapshot = { feed: Option.Option<Notices>; now: number };
export function nextDelay(previous: number, healthy: boolean): number {
  return healthy ? 30000 : Math.min(120000, Math.max(30000, previous * 2));
}
function observe({ feed, now }: Snapshot, previous: number): number {
  const report = published(Option.getOrUndefined(feed), "", now, { board: true });
  const delay = nextDelay(previous, report.status === "published");
  metrics.notices(
    report.status === "published"
      ? { status: report.status, asOf: report.asOf, count: report.total }
      : { status: report.status, retrySeconds: delay / 1000 },
  );
  return delay;
}
export function shareAlerts(
  read: Effect.Effect<Snapshot>,
): Effect.Effect<Stream.Stream<Snapshot>, never, Scope.Scope> {
  const updates = Stream.unfold(0, (delay) =>
    clock.wait(delay).pipe(
      Effect.andThen(read),
      Effect.map((snapshot) => [snapshot, observe(snapshot, delay)] as const),
    ),
  );
  return Stream.share(updates, { capacity: 1, strategy: "sliding", replay: 1 });
}
// The process owns the hub. Stream.share runs its refresh loop only while subscribed.
const shared = Effect.runSync(
  Scope.provide(Scope.makeUnsafe())(shareAlerts(railwayData.chat.alerts)),
);
export function officialNotices(
  query: string,
  scope?: { id?: string; board?: boolean },
): Effect.Effect<NoticeReport> {
  if (recording !== undefined) return Effect.succeed({ status: "recording" });
  return Effect.flatMap(Stream.runHead(shared), (first) =>
    Effect.map(clock.now, (now) =>
      published(
        Option.getOrUndefined(Option.flatMap(first, (snapshot) => snapshot.feed)),
        query,
        now,
        scope,
      ),
    ),
  );
}
const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });
async function boardEvent(snapshot: Snapshot): Promise<string> {
  const report = published(Option.getOrUndefined(snapshot.feed), "", snapshot.now, { board: true });
  if (report.status !== "published") return JSON.stringify(report);
  const date = madrid.format(Date.parse(report.asOf));
  const table = await loadTimetable(date).catch(() => undefined);
  return JSON.stringify(noticeBoard(report, table?.date === date ? table : undefined));
}
export function noticeEvents(signal: AbortSignal): Response {
  const boards =
    recording === undefined
      ? shared.pipe(
          Stream.mapEffect((snapshot) => Effect.promise(() => boardEvent(snapshot))),
          Stream.changes,
          Stream.map((json) => "data: " + json + "\n\n"),
        )
      : Stream.make('data: {"status":"recording"}\n\n');
  const keepAlive = Stream.tick("15 seconds").pipe(Stream.map(() => ": keepalive\n\n"));
  const events = Stream.merge(boards, keepAlive).pipe(Stream.encodeText);
  return new Response(Stream.toReadableStreamWith(events, Context.empty(), { signal }), {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
