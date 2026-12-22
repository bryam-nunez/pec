import { useLanguage } from "../language";
import { mapLabel } from "./map-language";
import type { Board } from "@/app/interfaces/notice-board";
import type { JSX } from "react";
import { toggle, runningLate, type Trains, type Filter } from "./network";
import { summarizeDelays } from "./railway-map/train-preview";

type Stats = {
  alerts?: { data?: Board; open: boolean; toggle: () => void };
  filters: Filter[];
  visible: Trains;
  total?: number;
  warning?: string;
  apply: (f: Filter[]) => void;
  select: (id: string) => void;
};
export function Summary(props: Stats): JSX.Element {
  const { alerts, filters, visible, total, warning, apply, select } = props;
  const { t, language } = useLanguage();
  const chips = <ActiveFilters filters={filters} apply={apply} />;
  if (warning || total === undefined)
    return (
      <footer>
        {warning ? (
          <span role="alert" className="font-semibold text-foreground">
            {t("Fleet error", "Error de flota")} · {mapLabel(warning, language)}
          </span>
        ) : (
          <span role="status">{t("Waiting for fleet data…", "Esperando datos de la flota…")}</span>
        )}
        {chips}
        <AlertPill alerts={alerts} />
      </footer>
    );
  const { late, worstDelay } = summarizeDelays(visible.map((t) => t.delayMinutes));
  const worst = visible.find((t) => t.delayMinutes === worstDelay);

  return (
    <footer>
      <TrainCount visible={visible.length} total={total} apply={apply} />
      {chips}
      <LateToggle filters={filters} late={late} apply={apply} />
      <button
        title={t("Worst delay", "Mayor retraso")}
        disabled={!worstDelay}
        onClick={() => worst && select(worst.id)}
      >
        <strong key={worstDelay}>
          {worstDelay === null ? t("Unknown", "Sin datos") : "+" + worstDelay + " min"}
        </strong>{" "}
        <span>
          {t("Worst", "Mayor")}
          <span className="metric-detail">{t(" delay", " retraso")}</span>
        </span>
      </button>
      <AlertPill alerts={alerts} />
    </footer>
  );
}

function LateToggle({
  filters,
  late,
  apply,
}: Pick<Stats, "filters" | "apply"> & { late: number | null }): JSX.Element {
  const { t } = useLanguage();
  const active = filters.some((f) => f.field === runningLate.field);
  return (
    <button
      className="late-toggle"
      aria-pressed={active}
      disabled={!active && !late}
      onClick={() => apply(toggle(filters, runningLate))}
    >
      <strong key={late} className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="late-dot size-2 rounded-full bg-amber-500" />
        {late ?? (active ? 0 : t("Unknown", "Sin datos"))}
        {active && (
          <span aria-hidden="true" className="text-sm">
            ×
          </span>
        )}
      </strong>{" "}
      <span>
        <span className="metric-detail">{t("Running ", "Con ")}</span>
        {t("late", "retraso")}
      </span>
    </button>
  );
}

function ActiveFilters({ filters, apply }: Pick<Stats, "filters" | "apply">): JSX.Element | null {
  const { language, t } = useLanguage();
  const visible = filters.filter((f) => f.field !== runningLate.field);
  if (!visible.length) return null;
  return (
    <div
      className="active-filters"
      role="group"
      aria-label={t("Active filters", "Filtros activos")}
    >
      {visible.map((f) => (
        <button
          key={f.field + f.value}
          className="chip"
          aria-label={t(
            "Remove " + f.field + " filter " + (f.label ?? f.value),
            "Quitar filtro de " +
              mapLabel(f.field, language) +
              " · " +
              mapLabel(f.label ?? f.value, language),
          )}
          title={mapLabel(f.field, language) + " · " + mapLabel(f.label ?? f.value, language)}
          onClick={() => apply(toggle(filters, f))}
        >
          <span className="truncate">
            <span className="detail-label">{mapLabel(f.field, language)} · </span>
            {mapLabel(f.label ?? f.value, language)}
          </span>
          <span aria-hidden="true">×</span>
        </button>
      ))}
      {filters.length > 1 && (
        <button className="shrink-0 text-muted-foreground" onClick={() => apply([])}>
          {t("Clear all", "Borrar todo")}
        </button>
      )}
    </div>
  );
}

function AlertPill({ alerts }: Pick<Stats, "alerts">): JSX.Element | null {
  const { t } = useLanguage();
  if (!alerts) return null;
  const count = alerts.data?.status === "published" ? alerts.data.items.length : "—";
  return (
    <button
      className="alerts-pill"
      aria-label={t("Service alerts ", "Avisos del servicio ") + count}
      title={t("Official Cercanías alerts", "Avisos oficiales de Cercanías")}
      aria-expanded={alerts.open}
      aria-controls="service-alerts"
      onClick={alerts.toggle}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M12 3 2 21h20L12 3ZM12 9v5m0 2v2" />
      </svg>
      <strong key={count}>{count}</strong>
      <span>{t("Alerts", "Avisos")}</span>
    </button>
  );
}

function TrainCount({
  visible,
  total,
  apply,
}: Pick<Stats, "apply"> & { visible: number; total: number }): JSX.Element {
  const { t } = useLanguage();
  const count = visible === total ? total : visible + t(" of ", " de ") + total;
  return (
    <button title={t("Show all trains", "Mostrar todos los trenes")} onClick={() => apply([])}>
      <strong key={"short-" + count} className="short-count">
        {visible}/{total}
      </strong>
      <strong key={count} className="full-count">
        {count}
      </strong>{" "}
      <span>{total === 1 ? t("train", "tren") : t("trains", "trenes")}</span>
    </button>
  );
}
