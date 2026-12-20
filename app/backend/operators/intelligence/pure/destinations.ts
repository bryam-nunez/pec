import { Schema } from "effect";
import type { FleetSnapshot } from "@/app/interfaces/fleet";

const group = Schema.Struct({
  destination: Schema.String,
  late: Schema.Int,
  worstMinutes: Schema.Int,
});
export const destinationReport = Schema.Union([
  Schema.Struct({ status: Schema.Literal("unavailable") }),
  Schema.Struct({
    status: Schema.Literals(["live", "recording"]),
    updatedAt: Schema.String,
    totalGroups: Schema.Int,
    unlocatedLate: Schema.Int,
    groups: Schema.Array(group),
  }),
]);
export function destinations(
  snapshot: FleetSnapshot | null,
  recorded: boolean,
): typeof destinationReport.Type {
  if (!snapshot) return { status: "unavailable" };
  const byCode = new Map<string, typeof group.Type>();
  let unlocatedLate = 0;
  for (const train of snapshot.trains) {
    const { destinationCode, delayMinutes } = train;
    if (delayMinutes === null || delayMinutes <= 0) continue;
    if (!destinationCode) {
      unlocatedLate++;
      continue;
    }
    byCode.set(
      destinationCode,
      addDelay(byCode.get(destinationCode), train.destinationName || destinationCode, delayMinutes),
    );
  }
  const groups = [...byCode.values()].filter((item) => item.late >= 2);
  groups.sort(
    (a, b) =>
      b.late - a.late ||
      b.worstMinutes - a.worstMinutes ||
      a.destination.localeCompare(b.destination),
  );
  return {
    status: recorded ? "recording" : "live",
    updatedAt: snapshot.updatedAt,
    totalGroups: groups.length,
    unlocatedLate,
    groups: groups.slice(0, 10),
  };
}

function addDelay(
  previous: typeof group.Type | undefined,
  destination: string,
  minutes: number,
): typeof group.Type {
  return {
    destination: previous?.destination ?? destination,
    late: (previous?.late ?? 0) + 1,
    worstMinutes: Math.max(previous?.worstMinutes ?? 0, minutes),
  };
}
