import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";

export type TrainSelection = {
  ids: ReadonlySet<string>;
  activeId: string | null;
};

export function selectGroup(ids: readonly string[]): TrainSelection {
  return { ids: new Set(ids), activeId: ids.length === 1 ? ids[0] : null };
}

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
