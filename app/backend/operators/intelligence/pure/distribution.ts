import { Schema } from "effect";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { band, bands } from "@/app/interfaces/delay-bands";

export const distributionReport = Schema.Union([
  Schema.Struct({ status: Schema.Literal("unavailable") }),
  Schema.Struct({
    status: Schema.Literals(["live", "recording"]),
    updatedAt: Schema.String,
    counts: Schema.Array(Schema.Struct({ range: Schema.String, trains: Schema.Int })),
  }),
]);
export function distribution(
  snapshot: FleetSnapshot | null,
  recorded: boolean,
): typeof distributionReport.Type {
  if (!snapshot) return { status: "unavailable" };
  const counts = bands.map(([range]) => ({ range, trains: 0 }));
  for (const train of snapshot.trains) counts[band(train.delayMinutes)].trains++;
  return { status: recorded ? "recording" : "live", updatedAt: snapshot.updatedAt, counts };
}
