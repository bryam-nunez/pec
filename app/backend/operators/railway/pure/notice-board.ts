import type { Notice, NoticeReport } from "../../../../interfaces/notices";
import type { Board, Coverage } from "../../../../interfaces/notice-board";
import type { Timetable } from "./timetable-schema";

export function noticeBoard(report: NoticeReport, table?: Timetable): Board {
  if (report.status !== "published") return report;
  const items = report.notices.map(({ id, message, stops, routes }) => ({
    id,
    message,
    stations: stops.map((code) => table?.stations[code] ?? code),
    lines: [...new Set(routes.map((code) => table?.noticeRoutes?.[code]?.label ?? code))],
  }));
  return { status: "published", asOf: report.asOf, items };
}

export function noticeCoverage(notice: Notice, table?: Timetable): Coverage {
  const points = notice.stops.flatMap((code) => {
    const point = table?.coordinates?.[code];
    return point ? [point] : [];
  });
  const routes = notice.routes.map((code) => table?.noticeRoutes?.[code]);
  const ids = [...new Set(routes.flatMap((route) => route?.shapes ?? []))];
  const paths = ids.flatMap((id) => {
    const shape = table?.shapes?.[id];
    return shape && shape.length > 1 ? [shape] : [];
  });
  return {
    id: notice.id,
    points,
    paths,
    missing:
      points.length < notice.stops.length || routes.some((r) => !r) || paths.length < ids.length,
  };
}
