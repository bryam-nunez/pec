import type { JSX } from "react";
import type { Overview } from "../../interfaces/monitoring";

type Signal = { label: string; value: string; warn?: boolean };
function uptime(seconds: number): string {
  if (seconds < 60) return Math.floor(seconds) + " s";
  return Math.floor(seconds / 3600) + " h " + Math.floor((seconds % 3600) / 60) + " min";
}
function Signals({ data: d }: { data: Overview }): JSX.Element {
  const signals: Signal[] = [
    { label: "Server uptime", value: uptime(d.host.uptime) },
    { label: "Resident memory", value: Math.round(d.host.rss / 1048576) + " MiB" },
    {
      label: "Request queue",
      value: d.operations.jobs ? d.operations.jobs + " in progress" : "Idle",
    },
    { label: "AI assistant", value: d.ai.active ? d.ai.active + " answering" : "Idle" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 @min-[740px]:grid-cols-4">
      {signals.map(({ label, value, warn }) => (
        <div key={label} className="rounded-xl border bg-card px-4 py-3">
          <dt className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className={
                "size-2 shrink-0 rounded-full " +
                (warn
                  ? "bg-amber-500"
                  : value === "Idle" || value === "Waiting"
                    ? "bg-muted-foreground"
                    : "bg-emerald-500")
              }
            />
            {label}
          </dt>
          <dd className="mt-1 text-sm font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function Timing({
  label,
  ms,
  peak,
}: {
  label: string;
  ms: number | null;
  peak: number;
}): JSX.Element {
  return (
    <div className="grid grid-cols-[6rem_1fr_5rem] items-center gap-2 text-sm">
      <span>{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-foreground"
          style={{ width: ((ms ?? 0) / peak) * 100 + "%" }}
        />
      </div>
      <strong className="text-right font-medium">
        {ms === null ? "—" : ms.toLocaleString("en-GB") + " ms"}
      </strong>
    </div>
  );
}
function insight({ waitMs, providerMs }: Overview["operations"]): string {
  if (waitMs === null || providerMs === null) return "Waiting for a railway request";
  if (waitMs === providerMs) return "Queue and provider times are equal";
  return waitMs > providerMs
    ? "Waiting in the queue takes longer"
    : "Provider responses take longer";
}
export function Health({ data }: { data: Overview }): JSX.Element {
  const op = data.operations;
  const peak = Math.max(1, op.waitMs ?? 0, op.providerMs ?? 0);
  const total = op.hits + op.misses;
  return (
    <section className="grid gap-4">
      <Signals data={data} />
      <div className="rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Outbound requests</h2>
          <span className="text-xs text-muted-foreground">Effect metrics · since server start</span>
        </div>
        <div className="mt-4 grid gap-5 @min-[690px]:grid-cols-[3fr_2fr]">
          <div className="grid content-start gap-3">
            <p className="text-sm font-medium">{insight(op)}</p>
            <Timing label="Queue wait" ms={op.waitMs} peak={peak} />
            <Timing label="Provider" ms={op.providerMs} peak={peak} />
            <p className="text-xs text-muted-foreground">
              Mean per attempt · Calls {op.requests} · Errors {op.errors} · Retries {op.retries}
            </p>
          </div>
          <div className="grid content-start gap-2 rounded-xl bg-muted p-4 text-sm">
            <span>Route, stop and history cache hit rate</span>
            <strong className="text-2xl">
              {total ? Math.round((op.hits / total) * 100) + "%" : "—"}
            </strong>
            <p className="text-xs text-muted-foreground">
              {op.hits} hits · {op.misses} misses · {op.stale} stale fallbacks
            </p>
            <p className="text-xs text-muted-foreground">Shared lookups · {op.joined}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
