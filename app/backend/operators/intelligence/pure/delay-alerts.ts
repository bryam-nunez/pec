import { Schema } from "effect";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";

const signal = Schema.Struct({
  station: Schema.String,
  affected: Schema.Int,
  worstMinutes: Schema.Int,
  examples: Schema.Array(Schema.String),
});
export const alertReport = Schema.Union([
  Schema.Struct({ status: Schema.Literal("unavailable") }),
  Schema.Struct({
    status: Schema.Literals(["live", "recording"]),
    updatedAt: Schema.String,
    total: Schema.Int,
    signals: Schema.Array(signal),
    missingNextStop: Schema.Int,
  }),
]);

function groupSignals(trains: readonly TrainPosition[]): {
  groups: Map<string, typeof signal.Type>;
  missingNextStop: number;
} {
  const groups = new Map<string, typeof signal.Type>();
  let missingNextStop = 0;
  for (const train of trains) {
    const { delayMinutes, nextStationCode, trainCode } = train;
    if (delayMinutes === null || delayMinutes <= 15) continue;
    if (!nextStationCode) {
      missingNextStop++;
      continue;
    }
    const prior = groups.get(nextStationCode) ?? { affected: 0, worstMinutes: 0, examples: [] };
    groups.set(nextStationCode, {
      station: train.nextStationName || nextStationCode,
      affected: 1 + prior.affected,
      worstMinutes: Math.max(prior.worstMinutes, delayMinutes),
      examples: [...prior.examples, trainCode].slice(0, 5),
    });
  }
  return { groups, missingNextStop };
}

export function delayAlerts(
  snapshot: FleetSnapshot | null,
  recorded: boolean,
): typeof alertReport.Type {
  if (!snapshot) return { status: "unavailable" };
  const { groups, missingNextStop } = groupSignals(snapshot.trains);
  const signals = [...groups.values()].filter((item) => item.affected >= 2);
  signals.sort((a, b) => b.affected - a.affected || b.worstMinutes - a.worstMinutes);
  return {
    status: recorded ? "recording" : "live",
    updatedAt: snapshot.updatedAt,
    total: signals.length,
    signals: signals.slice(0, 10),
    missingNextStop,
  };
}
