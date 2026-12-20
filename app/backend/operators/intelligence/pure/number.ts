import { Schema } from "effect";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { describe, service } from "./selection";

export const numberReport = Schema.Union([
  Schema.Struct({ status: Schema.Literal("unavailable") }),
  Schema.Struct({
    status: Schema.Literals(["live", "recording"]),
    updatedAt: Schema.String,
    total: Schema.Int,
    matches: Schema.Array(
      Schema.Struct({
        ...service.fields,
        origin: Schema.NullOr(Schema.String),
        nextStop: Schema.NullOr(Schema.String),
      }),
    ),
  }),
]);
export function byNumber(
  snapshot: FleetSnapshot | null,
  code: string,
  recorded: boolean,
): typeof numberReport.Type {
  if (!snapshot) return { status: "unavailable" };
  const matches = snapshot.trains.filter(
    (train) => train.trainCode.toUpperCase() === code.toUpperCase(),
  );
  return {
    status: recorded ? "recording" : "live",
    updatedAt: snapshot.updatedAt,
    total: matches.length,
    matches: matches.slice(0, 10).map((train) => ({
      ...describe(train),
      origin: train.originName || null,
      nextStop: train.nextStationName || null,
    })),
  };
}
