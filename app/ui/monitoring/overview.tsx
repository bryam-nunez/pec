"use client";
import { useEffect, useState, type JSX } from "react";
import { Schema } from "effect";
import {
  overviewReport,
  type Overview as Dashboard,
  type Point,
} from "../../interfaces/monitoring";
import { Health } from "./health";

const madrid = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
function time(value: number | string): string {
  return madrid.format(new Date(value));
}
function duration(ms: number | null): string {
  if (ms === null) return "—";
  if (ms > 120000) return ">120 s";
  return ms < 1000 ? ms + " ms" : ms / 1000 + " s";
}
function number(n: number | null | undefined): string {
  return n?.toLocaleString("en-GB") ?? "—";
}
function useOverview(hours: number): { data?: Dashboard; failed: boolean } {
  const [data, setData] = useState<Dashboard>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh(): Promise<void> {
      try {
        const response = await fetch("/api/monitoring?hours=" + hours, {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        });
        if (!response.ok) throw new Error();
        const overview: unknown = await response.json();
        if (!Schema.is(overviewReport)(overview) || !overview.points.length) throw new Error();
        if (!controller.signal.aborted) {
          setData(overview);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void refresh();
    const interval = setInterval(() => void refresh(), 30000);
    return (): void => {
      clearInterval(interval);
      controller.abort();
    };
  }, [hours]);
  return { data: data?.hours === hours ? data : undefined, failed };
}

type ChartProps = {
  title: string;
  value: string;
  points: readonly Point[];
  field: "requests" | "errors" | "calls" | "latency";
};
function Chart({ title, value, points, field }: ChartProps): JSX.Element {
  const peak = Math.max(1, ...points.map((p) => p[field] ?? 0));
  const color = field === "errors" ? "bg-amber-500" : "bg-foreground";
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="text-sm text-muted-foreground">{title}</h2>
      <strong className="my-2 block text-3xl tracking-tight">{value}</strong>
      <div className="flex h-16 items-end gap-px border-b">
        {points.map((p) => {
          const n = p[field];
          const label = time(p.at);
          return (
            <div
              key={p.at}
              title={label + " · " + (field === "latency" ? duration(n) : number(n))}
              className="flex h-full flex-1 items-end hover:bg-muted"
            >
              {n !== null && (
                <div
                  className={color + " w-full rounded-t-sm"}
                  style={{ height: n ? Math.max(4, (n / peak) * 100) + "%" : "1px" }}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>{time(points[0].at)}</span>
        <span>Now</span>
      </div>
    </section>
  );
}
type Detail = [string, string | number];
function Panel({ title, items }: { title: string; items: Detail[] }): JSX.Element {
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <dl className="divide-y">
        {items.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-2 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
function Details({ data: d }: { data: Dashboard }): JSX.Element {
  const { traffic: t, ai } = d;
  return (
    <div className="grid gap-4 @min-[820px]:grid-cols-3">
      <Panel
        title="System"
        items={[
          ["Median response", duration(t.p50)],
          ["P95 response", duration(t.p95)],
          ["Error rate", t.requests ? ((t.errors / t.requests) * 100).toFixed(1) + "%" : "—"],
          ["Resident memory", mib(d.host.rss)],
          ["Heap used", mib(d.host.heapUsed)],
          ["Heap allocated", mib(d.host.heapTotal)],
          ["Monitoring since", time(d.started)],
        ]}
      />
      <Panel
        title="AI assistant"
        items={[
          ["Active answers", ai.active],
          ["Completed", ai.completed],
          ["Failed", ai.failed],
          ["Cancelled", ai.cancelled],
          ["Median first text", duration(ai.firstText)],
          ["Median completion", duration(ai.duration)],
          ["Reported tokens", ai.usage ? number(ai.tokens) : "—"],
          ["Usage reports", ai.usage],
        ]}
      />
      <Panel
        title="Connections"
        items={[
          ["Fleet streams opened", d.streams],
          ["Connected now", d.connections],
          ["Upstream interruptions", d.disconnects],
          ["Snapshots received", d.snapshots],
          ["Feed update", d.railway ? time(d.railway.at) : "Waiting"],
          ["Alert source", d.notices?.status ?? "Waiting"],
          ["Alert retry interval", d.notices?.retrySeconds ? d.notices.retrySeconds + " s" : "—"],
        ]}
      />
    </div>
  );
}
function Routes({ data }: { data: Dashboard }): JSX.Element {
  return (
    <section className="overflow-auto rounded-2xl border bg-card p-5">
      <h2 className="text-lg font-semibold">API traffic</h2>
      <table className="mt-3 w-full whitespace-nowrap text-right text-sm">
        <thead className="text-muted-foreground">
          <tr>
            {["Route", "Requests", "Errors", "Median", "P95"].map((label) => (
              <th key={label} className="py-2 pl-4 font-medium first:pl-0 first:text-left">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.routes.map((row) => (
            <tr key={row.name} className="border-t">
              <th className="py-2 text-left font-mono font-normal">/api/{row.name}</th>
              <td>{number(row.requests)}</td>
              <td>{row.errors}</td>
              <td>{duration(row.p50)}</td>
              <td>{duration(row.p95)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
function Summary({ data: d }: { data: Dashboard }): JSX.Element {
  return (
    <>
      <div className="grid gap-4 @min-[420px]:grid-cols-2 @min-[830px]:grid-cols-4">
        <Chart
          title="API requests"
          value={number(d.traffic.requests)}
          points={d.points}
          field="requests"
        />
        <Chart
          title="HTTP errors"
          value={number(d.traffic.errors)}
          points={d.points}
          field="errors"
        />
        <Chart title="Model calls" value={number(d.ai.calls)} points={d.points} field="calls" />
        <Chart
          title="P95 response"
          value={duration(d.traffic.p95)}
          points={d.points}
          field="latency"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Each bar covers {d.hours} min. Response time gaps indicate no requests.
      </p>
      <Details data={d} />
      <Routes data={d} />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Response times measure time to response headers. Percentiles use approximate upper bounds.
        Token totals include only reported usage. This server keeps up to 24 hours in memory and
        clears metrics on restart.
      </p>
    </>
  );
}
export function OverviewPanel(): JSX.Element {
  const [hours, setHours] = useState(1);
  const { data, failed } = useOverview(hours);
  return (
    <div className="@container mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:px-6 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-4 pr-9">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            PEC <span className="text-muted-foreground">/</span> Monitoring
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data ? "Updated " + time(data.now) + " · Madrid" : "Waiting for data"} · Refresh every
            30 s
          </p>
        </div>
        <div className="flex rounded-full border bg-card p-1">
          {[1, 6, 24].map((h) => (
            <button
              type="button"
              key={h}
              aria-pressed={hours === h}
              onClick={() => setHours(h)}
              className="cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {h}h
            </button>
          ))}
        </div>
      </header>
      {failed && (
        <p role="alert">Refresh failed. Displayed readings may be stale. Retrying automatically.</p>
      )}
      {data && (
        <>
          <Health data={data} />
          <Summary data={data} />
        </>
      )}
    </div>
  );
}
function mib(bytes: number): string {
  return Math.round(bytes / 1048576) + " MiB";
}
