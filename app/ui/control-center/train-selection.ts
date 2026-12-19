import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";

export type TrainSelection = string | null;
export type ClusterChoices = { ids: ReadonlySet<string>; x: number; y: number; above: boolean };

function byDelay(a: TrainPosition, b: TrainPosition): number {
  const first = a.delayMinutes ?? -Infinity;
  const second = b.delayMinutes ?? -Infinity;
  if (first !== second) return second - first;
  return a.trainCode.localeCompare(b.trainCode) || a.id.localeCompare(b.id);
}

export function selectedTrains(
  fleet: FleetSnapshot | null,
  ids: ReadonlySet<string>,
): TrainPosition[] {
  if (!fleet || !ids.size) return [];
  return fleet.trains.filter((train) => ids.has(train.id)).sort(byDelay);
}
