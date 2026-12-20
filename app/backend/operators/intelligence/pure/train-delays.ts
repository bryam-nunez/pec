import { Schema } from "effect";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";

const delayedTrain = Schema.Struct({
  trainCode: Schema.String,
  service: Schema.NullOr(Schema.String),
  origin: Schema.NullOr(Schema.String),
  destination: Schema.NullOr(Schema.String),
  delayMinutes: Schema.Int,
});

export const delayReport = Schema.Union([
  Schema.Struct({ status: Schema.Literal("unavailable") }),
  Schema.Struct({
    status: Schema.Literals(["live", "recording"]),
    updatedAt: Schema.String,
    total: Schema.Int,
    unknownDelay: Schema.Int,
    late: Schema.Int,
    mostDelayed: Schema.Array(delayedTrain),
  }),
]);

function reportedLate(train: TrainPosition): train is TrainPosition & { delayMinutes: number } {
  return train.delayMinutes !== null && train.delayMinutes > 0;
}

export function trainDelays(
  snapshot: FleetSnapshot | null,
  recorded: boolean,
): typeof delayReport.Type {
  if (!snapshot) return { status: "unavailable" };
  const late = snapshot.trains.filter(reportedLate);
  late.sort((a, b) => b.delayMinutes - a.delayMinutes || a.trainCode.localeCompare(b.trainCode));
  return {
    status: recorded ? "recording" : "live",
    updatedAt: snapshot.updatedAt,
    total: snapshot.trains.length,
    unknownDelay: snapshot.trains.filter((train) => train.delayMinutes === null).length,
    late: late.length,
    mostDelayed: late.slice(0, 10).map((train) => ({
      trainCode: train.trainCode,
      service: train.line ?? train.productName ?? null,
      origin: train.originName ?? null,
      destination: train.destinationName ?? null,
      delayMinutes: train.delayMinutes,
    })),
  };
}
