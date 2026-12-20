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
// Renfe may split one notice across multiple groups of informed entities.
function activeNotices(feed: Notices, at: number): Array<{ id: string; alert: Alert }> {
  const grouped = new Map<string, Alert[]>();
  for (const { id, alert } of feed.entity) {
    if (!active(alert, at)) continue;
    const entries = grouped.get(id) ?? [];
    entries.push(alert);
    grouped.set(id, entries);
  }
  return Array.from(grouped, ([id, entries]) => {
    const messages = entries.map((alert) => {
      const text = alert.descriptionText.translation;
      return (text.find((t) => t.language === "es") ?? text[0]).text;
    });
    const text = [...new Set(messages)].join("\n\n");
    return {
      id,
      alert: {
        informedEntity: entries.flatMap((entry) => entry.informedEntity),
        descriptionText: { translation: [{ text }] },
      },
    };
  });
}
export function published(
  feed: Notices | undefined,
  query: string,
  now: number,
  scope?: { id?: string; board?: boolean },
): typeof noticeReport.Type {
  if (!feed) return { status: "unavailable" };
  const at = Number(feed.header.timestamp);
  const age = now - at * 1000;
  if (age > 120000 || age < -30000) return { status: "outdated" };
  const current = activeNotices(feed, at);
  const key = normalize(query);
  const matches = current.flatMap(({ id, alert }) => {
    if (scope?.id !== undefined && scope.id !== id) return [];
    const message = alert.descriptionText.translation[0].text;
    const stops = codes(alert, "stopId"),
      routes = codes(alert, "routeId");
    if (!normalize([message, ...stops, ...routes].join(" ")).includes(key)) return [];
    return [
      {
        id,
        message: scope ? message : message.slice(0, 600),
        stops: scope ? stops : stops.slice(0, 20),
        routes: scope ? routes : routes.slice(0, 20),
      },
    ];
  });
  return {
    status: "published",
    asOf: new Date(at * 1000).toISOString(),
    source: noticeSource,
    total: current.length,
    matching: matches.length,
    notices: scope?.board ? matches : matches.slice(0, 8),
  };
}
