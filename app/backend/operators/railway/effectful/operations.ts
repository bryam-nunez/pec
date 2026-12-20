import { Effect, Metric } from "effect";

// Fixed names only. Never label measurements with train IDs or passenger queries.
export const operations = {
  jobs: Metric.gauge("pec.railway.jobs"),
  wait: Metric.histogram("pec.railway.wait_ms", {
    boundaries: [1, 10, 50, 100, 250, 500, 1000, 5000, 15000],
  }),
  provider: Metric.timer("pec.railway.provider"),
  retries: Metric.counter("pec.railway.retries"),
  errors: Metric.counter("pec.railway.errors"),
  hits: Metric.counter("pec.railway.cache_hits"),
  misses: Metric.counter("pec.railway.cache_misses"),
  stale: Metric.counter("pec.railway.cache_fallbacks"),
  joined: Metric.counter("pec.railway.joined"),
};
function mean(state: Metric.HistogramState): number | null {
  return state.count ? Math.round(state.sum / state.count) : null;
}
export const readOperations = Effect.gen(function* () {
  const wait = yield* Metric.value(operations.wait);
  const provider = yield* Metric.value(operations.provider);
  return {
    jobs: (yield* Metric.value(operations.jobs)).value,
    waitMs: mean(wait),
    providerMs: mean(provider),
    requests: provider.count,
    retries: (yield* Metric.value(operations.retries)).count,
    errors: (yield* Metric.value(operations.errors)).count,
    hits: (yield* Metric.value(operations.hits)).count,
    misses: (yield* Metric.value(operations.misses)).count,
    stale: (yield* Metric.value(operations.stale)).count,
    joined: (yield* Metric.value(operations.joined)).count,
  };
});
