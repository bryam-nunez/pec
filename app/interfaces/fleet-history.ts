import { Schema } from "effect";
import type { FleetSnapshot } from "./fleet";
const point = Schema.Struct({
  at: Schema.String,
  total: Schema.Int,
  late: Schema.Int,
  unknown: Schema.Int,
  worstMinutes: Schema.NullOr(Schema.Int),
});
export type Minute = typeof point.Type;
export const trendReport = Schema.Struct({
  source: Schema.Literals(["live", "recording"]),
  status: Schema.Literals(["unavailable", "warming", "ready"]),
  minutesRequested: Schema.Int,
  missingMinutes: Schema.Int,
  samples: Schema.Array(point),
});

export function accumulate(history: readonly Minute[], snapshot: FleetSnapshot): Minute[] {
  const minute = Math.floor(Date.parse(snapshot.updatedAt) / 60000);
  const retained = history.filter((sample) => {
    const age = minute - Math.floor(Date.parse(sample.at) / 60000);
    return age > 0 && age < 60;
  });
  let late = 0,
    unknown = 0,
    worstMinutes: number | null = null;
  for (const { delayMinutes } of snapshot.trains) {
    if (delayMinutes === null) {
      unknown++;
      continue;
    }
    if (delayMinutes > 0) late++;
    worstMinutes = Math.max(worstMinutes ?? 0, delayMinutes);
  }
  return [
    ...retained,
    { at: snapshot.updatedAt, total: snapshot.trains.length, late, unknown, worstMinutes },
  ];
}

export function recent(
  history: readonly Minute[],
  minutesRequested: number,
  recorded: boolean,
): typeof trendReport.Type {
  const latest = history.at(-1);
  const end = latest ? Math.floor(Date.parse(latest.at) / 60000) : 0;
  const samples = history.filter(
    (sample) => end - Math.floor(Date.parse(sample.at) / 60000) < minutesRequested,
  );
  return {
    source: recorded ? "recording" : "live",
    status: !samples.length ? "unavailable" : samples.length === 1 ? "warming" : "ready",
    minutesRequested,
    missingMinutes: minutesRequested - samples.length,
    samples,
  };
}
