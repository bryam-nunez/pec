import type { JSX } from "react";
import { toggle, runningLate, type Trains, type Filter } from "./network";
import { summarizeDelays } from "./railway-map/train-preview";

type Stats = {
  filters: Filter[];
  visible: Trains;
  total?: number;
  warning?: string;
  apply: (f: Filter[]) => void;
  select: (id: string) => void;
};
export function Summary({ filters, visible, total, warning, apply, select }: Stats): JSX.Element {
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
      </footer>
    );
  const { late, worstDelay } = summarizeDelays(visible.map((t) => t.delayMinutes));
  const worst = visible.find((t) => t.delayMinutes === worstDelay);
  const count = visible.length === total ? total : visible.length + " of " + total;
  return (
    <footer>
      <button title="Show all trains" onClick={() => apply([])}>
        <span className="full-count">
          {count} {total === 1 ? "train" : "trains"}
        </span>
        <span className="short-count" aria-hidden="true">
          {visible.length}/{total}
        </span>
      </button>
      {chips}
      <LateToggle filters={filters} late={late} apply={apply} />
      <button title="Worst delay" disabled={!worstDelay} onClick={() => worst && select(worst.id)}>
        <span className="detail-label">Worst </span>
        {worstDelay === null ? "unknown" : "+" + worstDelay + " min"}
      </button>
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
      <span aria-hidden="true" className="size-2 rounded-full bg-amber-500" />
      {active || late !== null ? (
        <>
          {late ?? 0}{" "}
          <span>
            <span className="detail-label">running </span>late
          </span>
        </>
      ) : (
        "Delays unknown"
      )}
      {active && <span aria-hidden="true">×</span>}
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
