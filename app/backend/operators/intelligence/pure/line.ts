import { Schema } from "effect";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { trainDelays, delayReport } from "./train-delays";

export const lineReport = Schema.Union([
  delayReport,
  Schema.Struct({ status: Schema.Literal("no-selection") }),
]);
export function lineDelays(
  snapshot: FleetSnapshot | null,
  line: string | undefined,
  recorded: boolean,
): typeof lineReport.Type {
  if (!line) return { status: "no-selection" };
  return trainDelays(
    snapshot && { ...snapshot, trains: snapshot.trains.filter((train) => train.line === line) },
    recorded,
  );
}
