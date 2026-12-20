import { useLanguage } from "../language";
import type { JSX } from "react";
import type { Alerts } from "./use-notices";
import type { BoardItem, Board } from "@/app/interfaces/notice-board";

const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid",
  hour: "2-digit",
  minute: "2-digit",
});
type Translate = ReturnType<typeof useLanguage>["t"];
function status(t: Translate, data?: Board): string {
  if (!data) return t("Checking Renfe notices…", "Consultando avisos de Renfe…");
  switch (data.status) {
    case "recording":
      return t(
        "Official notices are unavailable in recordings.",
        "Los avisos oficiales no están disponibles en las grabaciones.",
      );
    case "unavailable":
      return t(
        "Renfe notices unavailable. Retrying automatically.",
        "Avisos de Renfe no disponibles. Reintentando…",
      );
    case "outdated":
      return t(
        "Renfe notices are out of date. Retrying automatically.",
        "Avisos de Renfe desactualizados. Reintentando…",
      );
    case "published":
      return (
        t("Updated ", "Actualizado a las ") +
        time.format(Date.parse(data.asOf)) +
        t(" Madrid time", " (hora de Madrid)")
      );
  }
}
export function NoticePanel({ alerts, ask }: { alerts: Alerts; ask: () => void }): JSX.Element {
  const { t } = useLanguage();
  const { data, item } = alerts;
  const items = data?.status === "published" ? data.items : [];
  return (
    <aside
      id="service-alerts"
      aria-label={t("Service alerts", "Avisos del servicio")}
      className="pointer-events-auto flex max-h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-background text-sm shadow-lg"
    >
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <h2 className="font-semibold">{t("Service alerts", "Avisos del servicio")}</h2>
          <p className="text-xs text-muted-foreground">Renfe · Cercanías</p>
        </div>
        <button
          className="size-8 rounded-full text-xl hover:bg-muted"
          aria-label={t("Close service alerts", "Cerrar avisos del servicio")}
          onClick={alerts.close}
        >
          ×
        </button>
      </div>
      <p role="status" className="border-b px-4 py-2 text-xs text-muted-foreground">
        {status(t, data)}
      </p>
      <div className="min-h-0 overflow-y-auto">
        {data?.status === "published" && !items.length && (
          <p className="p-4">{t("No active notices reported.", "No hay avisos activos.")}</p>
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
              <strong className="block truncate">{label(entry, t)}</strong>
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
function label(item: BoardItem, t: Translate): string {
  return [...item.lines, ...item.stations].join(" · ") || t("Network notice", "Aviso de la red");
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
  const { t } = useLanguage();
  return (
    <div className="space-y-3 p-4">
      <button className="text-xs underline" onClick={() => alerts.choose()}>
        {t("← All alerts", "← Todos los avisos")}
      </button>
      <h3 className="font-semibold">{label(item, t)}</h3>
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
          {t("Renfe source", "Fuente de Renfe")}
        </a>
        <button
          onClick={() => {
            alerts.ask();
            ask();
          }}
          className="rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
        >
          {t("Ask AI", "Preguntar a la IA")}
        </button>
      </div>
    </div>
  );
}
