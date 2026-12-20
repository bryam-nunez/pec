export type Activity = {
  requests: number;
  errors: number;
  cancelled: number;
  lastMs: number;
  tokens: number | null;
  timings: number[];
  reported: number;
};
export const initial: Activity = {
  requests: 0,
  errors: 0,
  cancelled: 0,
  lastMs: 0,
  tokens: null,
  timings: [],
  reported: 0,
};
type Sample = { elapsed: number; failed: boolean; cancelled: boolean; tokens: number | null };
export function record(previous: Activity, sample: Sample): Activity {
  return {
    requests: previous.requests + 1,
    errors: previous.errors + Number(sample.failed),
    cancelled: previous.cancelled + Number(sample.cancelled),
    lastMs: sample.elapsed,
    tokens: sample.tokens === null ? previous.tokens : (previous.tokens ?? 0) + sample.tokens,
    reported: previous.reported + Number(sample.tokens !== null),
    timings: [...previous.timings, sample.elapsed].slice(-50),
  };
}
export function percentile(times: number[], fraction: number): number {
  const sorted = [...times].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * fraction) - 1] ?? 0;
}
