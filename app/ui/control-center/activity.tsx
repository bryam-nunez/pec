import { useState, type JSX } from "react";

export type Activity = {
  requests: number;
  errors: number;
  cancelled: number;
  lastMs: number;
  tokens: number | null;
};
export const initial: Activity = { requests: 0, errors: 0, cancelled: 0, lastMs: 0, tokens: null };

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
      set((previous) => ({
        requests: previous.requests + 1,
        errors: previous.errors + Number(failed),
        cancelled: previous.cancelled + Number(signal.aborted),
        lastMs: elapsed,
        tokens: tokens === null ? previous.tokens : (previous.tokens ?? 0) + tokens,
      }));
    }
  }
  return { stats, measure };
}

export function ActivityPanel({ stats }: { stats: Activity }): JSX.Element {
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
      <div className="absolute right-0 top-full z-30 w-48 rounded-xl border bg-background p-3 shadow-md">
        <strong>AI activity · this tab</strong>
        <dl className="mt-2 grid grid-cols-[1fr_auto] gap-1">
          <dt>Requests ended</dt>
          <dd>{stats.requests}</dd>
          <dt>Errors</dt>
          <dd>{stats.errors}</dd>
          <dt>Cancelled</dt>
          <dd>{stats.cancelled}</dd>
          <dt>Last request</dt>
          <dd>{stats.requests ? stats.lastMs + " ms" : "—"}</dd>
          <dt>Reported tokens</dt>
          <dd>{stats.tokens ?? "—"}</dd>
        </dl>
      </div>
    </details>
  );
}
