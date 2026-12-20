import { noticeSource, type noticeReport, type Notices } from "../../../../interfaces/notices";
type Alert = Notices["entity"][number]["alert"];
function active(alert: Alert, at: number): boolean {
  return (
    !alert.activePeriod?.length ||
    alert.activePeriod.some(
      (period) => Number(period.start ?? 0) <= at && Number(period.end ?? Infinity) > at,
    )
  );
}
function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
}
function codes(alert: Alert, key: "stopId" | "routeId"): string[] {
  return [...new Set(alert.informedEntity.flatMap((item) => (item[key] ? [item[key]] : [])))];
}
export function published(
  feed: Notices | undefined,
  query: string,
  now: number,
): typeof noticeReport.Type {
  if (!feed) return { status: "unavailable" };
  const at = Number(feed.header.timestamp);
  const age = now - at * 1000;
  if (age > 120000 || age < -30000) return { status: "outdated" };
  const current = feed.entity.filter((item) => active(item.alert, at));
  const key = normalize(query);
  const matches = current.flatMap(({ id, alert }) => {
    const text = alert.descriptionText.translation;
    const message = (text.find((t) => t.language === "es") ?? text[0]).text;
    const stops = codes(alert, "stopId"),
      routes = codes(alert, "routeId");
    if (!normalize([message, ...stops, ...routes].join(" ")).includes(key)) return [];
    return [
      {
        id,
        message: message.slice(0, 600),
        stops: stops.slice(0, 20),
        routes: routes.slice(0, 20),
      },
    ];
  });
  return {
    status: "published",
    asOf: new Date(at * 1000).toISOString(),
    source: noticeSource,
    total: current.length,
    matching: matches.length,
    notices: matches.slice(0, 8),
  };
}
