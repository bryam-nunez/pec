import { metrics } from "./monitoring";
import { noticePatterns, type patternReport } from "../operators/intelligence/pure/notice-patterns";
import { stationCatalog } from "./stations";
import { Effect, Option } from "effect";
import { recording } from "./settings";
import { railwayData } from "./railway";
import { published } from "../operators/intelligence/pure/notices";
import type { NoticeReport } from "../../interfaces/notices";
import { noticeBoard, noticeCoverage } from "../operators/railway/pure/notice-board";
import { loadTimetable } from "./railway-files";

export function officialNotices(
  query: string,
  scope?: { id?: string; board?: boolean },
): Effect.Effect<NoticeReport> {
  if (recording !== undefined) return Effect.succeed({ status: "recording" });
  return Effect.map(railwayData.chat.alerts, ({ feed, now }) =>
    published(Option.getOrUndefined(feed), query, now, scope),
  );
}
const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });
export async function noticeResponse(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get("id");
  const report = await Effect.runPromise(
    officialNotices("", id === null ? { board: true } : { id }),
    { signal: request.signal },
  );
  if (id === null)
    metrics.notices(
      report.status === "published"
        ? { status: report.status, asOf: report.asOf, count: report.total }
        : { status: report.status },
    );
  const headers = { "Cache-Control": "no-store" };
  if (report.status !== "published") return Response.json(report, { headers });
  const date = madrid.format(Date.parse(report.asOf));
  const loaded = await loadTimetable(date).catch(() => undefined);
  const table = loaded?.date === date ? loaded : undefined;
  if (id === null) return Response.json(noticeBoard(report, table), { headers });
  const item = report.notices.at(0);
  return item
    ? Response.json(noticeCoverage(item, table), { headers })
    : new Response(null, { status: 404, headers });
}

export function analyzeNotices(): Effect.Effect<typeof patternReport.Type> {
  return Effect.flatMap(officialNotices("", { board: true }), (report) => {
    if (report.status !== "published") return Effect.succeed(report);
    const date = madrid.format(Date.parse(report.asOf));
    return Effect.map(stationCatalog(date), (stations) => noticePatterns(report, stations));
  });
}
