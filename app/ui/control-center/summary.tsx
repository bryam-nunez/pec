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
export function Summary({
  alerts,
  filters,
  visible,
  total,
  warning,
  apply,
  select,
}: Stats): JSX.Element {
  const chips = <ActiveFilters filters={filters} apply={apply} />;
  if (warning || total === undefined)
    return (
      <footer>
        {warning ? (
          <span role="alert" className="font-semibold text-foreground">
            Fleet error · {warning}
          </span>
        ) : (
          <span role="status">Waiting for fleet data…</span>
        )}
        {chips}
        <AlertPill alerts={alerts} />
      </footer>
    );
  const { late, worstDelay } = summarizeDelays(visible.map((t) => t.delayMinutes));
  const worst = visible.find((t) => t.delayMinutes === worstDelay);
  const count = visible.length === total ? total : visible.length + " of " + total;
  return (
    <footer>
      <button title="Show all trains" onClick={() => apply([])}>
        <strong className="short-count">
          {visible.length}/{total}
        </strong>
        <strong className="full-count">{count}</strong>{" "}
        <span>{total === 1 ? "train" : "trains"}</span>
      </button>
      {chips}
      <LateToggle filters={filters} late={late} apply={apply} />
      <button title="Worst delay" disabled={!worstDelay} onClick={() => worst && select(worst.id)}>
        <strong>{worstDelay === null ? "Unknown" : "+" + worstDelay + " min"}</strong>{" "}
        <span>
          Worst<span className="metric-detail"> delay</span>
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
  const active = filters.some((f) => f.field === runningLate.field);
  return (
    <button
      className="late-toggle"
      aria-pressed={active}
      disabled={!active && !late}
      onClick={() => apply(toggle(filters, runningLate))}
    >
      <strong className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="late-dot size-2 rounded-full bg-amber-500" />
        {late ?? (active ? 0 : "Unknown")}
        {active && (
          <span aria-hidden="true" className="text-sm">
            ×
          </span>
        )}
      </strong>{" "}
      <span>
        <span className="metric-detail">Running </span>late
      </span>
    </button>
  );
}

function ActiveFilters({ filters, apply }: Pick<Stats, "filters" | "apply">): JSX.Element | null {
  const visible = filters.filter((f) => f.field !== runningLate.field);
  if (!visible.length) return null;
  return (
    <div className="active-filters" role="group" aria-label="Active filters">
      {visible.map((f) => (
        <button
          key={f.field + f.value}
          className="chip"
          aria-label={`Remove ${f.field} filter ${f.label ?? f.value}`}
          title={f.field + " · " + (f.label ?? f.value)}
          onClick={() => apply(toggle(filters, f))}
        >
          <span className="truncate">
            <span className="detail-label">{f.field} · </span>
            {f.label ?? f.value}
          </span>
          <span aria-hidden="true">×</span>
        </button>
      ))}
      {filters.length > 1 && (
        <button className="shrink-0 text-muted-foreground" onClick={() => apply([])}>
          Clear all
        </button>
      )}
    </div>
  );
}

function AlertPill({ alerts }: Pick<Stats, "alerts">): JSX.Element | null {
  if (!alerts) return null;
  const count = alerts.data?.status === "published" ? alerts.data.items.length : "—";
  return (
    <button
      className="alerts-pill"
      aria-label={"Service alerts " + count}
      title="Official Cercanías alerts"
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
      <strong>{count}</strong>
      <span>Alerts</span>
    </button>
  );
}
