import type { JSX } from "react";
import { bands, type Trains, type Filter } from "./network";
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
  if (warning)
    return (
      <footer className="text-red-700">
        <span role="alert">Fleet error · {warning}</span>
      </footer>
    );
  if (total === undefined)
    return (
      <footer>
        <span role="status">Waiting for fleet data…</span>
      </footer>
    );
  const { late, worstDelay } = summarizeDelays(visible.map((t) => t.delayMinutes));
  const worst = visible.find((t) => t.delayMinutes === worstDelay);
  const count = visible.length === total ? total : visible.length + " of " + total;
  return (
    <footer>
      <span className="hidden lg:inline">Network status</span>
      <button title="Show all trains" onClick={() => apply([])}>
        {count} {total === 1 ? "train" : "trains"}
      </button>
      <button disabled={!late} onClick={() => apply(lateOnly(filters))}>
        {late === null ? "Delays unknown" : late + " running late"}
      </button>
      <button disabled={!worstDelay} onClick={() => worst && select(worst.id)}>
        Worst {worstDelay === null ? "unknown" : "+" + worstDelay + " min"}
      </button>
    </footer>
  );
}

function lateOnly(filters: Filter[]): Filter[] {
  const current = filters.filter((f) => f.field === "Delay");
  const late = bands.slice(1, 5).map(([value]): Filter => ({ field: "Delay", value }));
  const selected = current.length
    ? late.filter((item) => current.some((f) => f.value === item.value))
    : late;
  return [...filters.filter((f) => f.field !== "Delay"), ...selected];
}
