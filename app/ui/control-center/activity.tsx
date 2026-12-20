import { initial, record, percentile, type Activity } from "./activity-summary";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { useState, type JSX } from "react";

export type { Activity };
export function useActivity(): {
  stats: Activity;
  measure: <T>(
    work: (usage: (count: number) => void) => Promise<T>,
    signal: AbortSignal,
  ) => Promise<T>;
} {
  const [stats, set] = useState(initial);
  async function measure<T>(
    work: (usage: (count: number) => void) => Promise<T>,
    signal: AbortSignal,
  ): Promise<T> {
    const start = performance.now();
    let tokens: number | null = null;
    let failed = false;
    try {
      return await work((count) => {
        tokens = (tokens ?? 0) + count;
      });
    } catch (error) {
      failed = !signal.aborted;
      throw error;
    } finally {
      const elapsed = Math.round(performance.now() - start);
      const sample = { elapsed, failed, cancelled: signal.aborted, tokens };
      set((previous) => record(previous, sample));
    }
  }
  return { stats, measure };
}

export function ActivityPanel({
  stats,
  fleet,
}: {
  stats: Activity;
  fleet?: FleetSnapshot | null;
}): JSX.Element {
  return (
    <details className="relative text-xs">
      <summary
        title="AI activity"
        aria-label="AI activity"
        className="cursor-pointer list-none rounded-lg p-2 text-muted-foreground hover:bg-muted"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M2 12h5l3-9 4 18 3-9h5" />
        </svg>
      </summary>
      <div className="absolute -right-12 top-full z-30 w-64 max-h-[60vh] overflow-auto rounded-xl border bg-background p-3 shadow-md">
        <strong>AI activity · this tab</strong>
        <Metrics stats={stats} />
        <div className="my-2 flex h-10 items-end gap-px" aria-label="Recent response durations">
          {stats.timings.map((ms, i) => (
            <span
              key={i}
              title={ms + " ms"}
              className="max-w-3 flex-1 bg-foreground"
              style={{ height: Math.max(3, (100 * ms) / Math.max(1, ...stats.timings)) + "%" }}
            />
          ))}
        </div>
        <FleetStatus fleet={fleet} />
      </div>
    </details>
  );
}

function FleetStatus({ fleet }: { fleet?: FleetSnapshot | null }): JSX.Element {
  if (!fleet) return <p>Fleet unavailable</p>;
  const delays = fleet.trains.map((t) => t.delayMinutes);
  return (
    <section className="border-t pt-2">
      <strong>Network · all trains</strong>
      <p>
        {fleet.trains.length} reports · {delays.filter((m) => m !== null && m > 0).length} late ·{" "}
        {delays.filter((m) => m === null).length} unknown
      </p>
      <time>{fleet.updatedAt}</time>
    </section>
  );
}

function Metrics({ stats }: { stats: Activity }): JSX.Element {
  return (
    <dl className="mt-2 grid grid-cols-[1fr_auto] gap-1">
      <dt>Requests ended</dt>
      <dd>{stats.requests}</dd>
      <dt>Errors</dt>
      <dd>{stats.errors}</dd>
      <dt>Cancelled</dt>
      <dd>{stats.cancelled}</dd>
      <dt>Last request</dt>
      <dd>{stats.requests ? stats.lastMs + " ms" : "—"}</dd>
      <dt>Completed</dt>
      <dd>{stats.requests - stats.errors - stats.cancelled}</dd>
      <dt>Median · last {stats.timings.length}</dt>
      <dd>{percentile(stats.timings, 0.5)} ms</dd>
      <dt>p95 latency</dt>
      <dd>{percentile(stats.timings, 0.95)} ms</dd>
      <dt>Usage reported</dt>
      <dd>
        {stats.reported}/{stats.requests}
      </dd>
      <dt>Reported tokens</dt>
      <dd>{stats.tokens ?? "—"}</dd>
    </dl>
  );
}
