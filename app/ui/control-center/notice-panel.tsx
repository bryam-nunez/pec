import type { JSX } from "react";
import type { Alerts } from "./use-notices";
import type { BoardItem, Board } from "@/app/interfaces/notice-board";

const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid",
  hour: "2-digit",
  minute: "2-digit",
});
function status(data?: Board): string {
  if (!data) return "Checking Renfe notices…";
  switch (data.status) {
    case "recording":
      return "Official notices are unavailable in recordings.";
    case "unavailable":
      return "Renfe notices unavailable. Retrying automatically.";
    case "outdated":
      return "Renfe notices are out of date. Retrying automatically.";
    case "published":
      return "Updated " + time.format(Date.parse(data.asOf)) + " Madrid time";
  }
}
export function NoticePanel({ alerts, ask }: { alerts: Alerts; ask: () => void }): JSX.Element {
  const { data, item } = alerts;
  const items = data?.status === "published" ? data.items : [];
  return (
    <aside
      id="service-alerts"
      aria-label="Service alerts"
      className="pointer-events-auto flex max-h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-background text-sm shadow-lg"
    >
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <h2 className="font-semibold">Service alerts</h2>
          <p className="text-xs text-muted-foreground">Renfe · Cercanías</p>
        </div>
        <button
          className="size-8 rounded-full text-xl hover:bg-muted"
          aria-label="Close service alerts"
          onClick={alerts.close}
        >
          ×
        </button>
      </div>
      <p role="status" className="border-b px-4 py-2 text-xs text-muted-foreground">
        {status(data)}
      </p>
      <div className="min-h-0 overflow-y-auto">
        {data?.status === "published" && !items.length && (
          <p className="p-4">No active notices reported.</p>
        )}
        {item ? (
          <NoticeDetail item={item} alerts={alerts} ask={ask} />
        ) : (
          items.map((entry) => (
            <button
              key={entry.id}
              onClick={() => alerts.choose(entry.id)}
              className="block w-full border-b px-4 py-3 text-left hover:bg-muted"
            >
              <strong className="block truncate">{label(entry)}</strong>
              <span lang="es" className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {entry.message}
              </span>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
function label(item: BoardItem): string {
  return [...item.lines, ...item.stations].join(" · ") || "Network notice";
}
function NoticeDetail({
  item,
  alerts,
  ask,
}: {
  item: BoardItem;
  alerts: Alerts;
  ask: () => void;
}): JSX.Element {
  return (
    <div className="space-y-3 p-4">
      <button className="text-xs underline" onClick={() => alerts.choose()}>
        ← All alerts
      </button>
      <h3 className="font-semibold">{label(item)}</h3>
      <p lang="es" className="whitespace-pre-line">
        {item.message}
      </p>
      <p className="text-xs text-muted-foreground">{alerts.status}</p>
      <div className="flex items-center justify-between">
        <a
          className="text-xs underline"
          href="https://data.renfe.com/es/dataset/incidencias-avisos"
          target="_blank"
          rel="noopener noreferrer"
        >
          Renfe source
        </a>
        <button
          onClick={() => {
            alerts.ask();
            ask();
          }}
          className="rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
        >
          Ask AI
        </button>
      </div>
    </div>
  );
}
