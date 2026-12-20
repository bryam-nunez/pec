import type { TrainPosition } from "@/app/interfaces/fleet";
import type { Coordinate } from "@/app/interfaces/rail-path";
import type { Station } from "@/app/interfaces/stations";

import { serviceDay } from "@/app/interfaces/journey";
import { resolveStopOrder, type StopOrders } from "@/app/interfaces/stop-order";

type Observation = { train: TrainPosition; movement?: number };
type Track = (
  trains: readonly TrainPosition[],
  stations: Station[],
  schedule?: StopOrders,
) => Map<string, number>;

// Clockwise from north. Scale longitude by latitude so diagonals match the map.
function bearing(from: TrainPosition, to: Coordinate, minimumMetres: number): number | undefined {
  const [lon, lat] = to;
  const east = (lon - from.longitude) * Math.cos(((lat + from.latitude) * Math.PI) / 360);
  const north = lat - from.latitude;
  if (Math.hypot(east, north) * 111_195 < minimumMetres) return;
  return ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360;
}

function movement(previous: Observation | undefined, train: TrainPosition): number | undefined {
  if (!previous) return;
  const from = previous.train;
  if (from.tripId !== train.tripId || from.trainCode !== train.trainCode) return;
  const elapsed = Date.parse(train.observedAt) - Date.parse(from.observedAt);
  if (elapsed === 0) return previous.movement;
  if (elapsed < 0 || elapsed > 120_000) return;
  return bearing(from, [train.longitude, train.latitude], 10);
}

// Different timetable variants can share a leg without proving the whole itinerary.
function agreedLeg(
  train: TrainPosition,
  trips: readonly (readonly string[])[],
  next: string,
): string | undefined {
  const relevant = trips.filter((codes) => codes.includes(next));
  if (relevant.length < 2) return;
  const following = new Set<string>();
  for (const codes of relevant) {
    const order = resolveStopOrder(train, [codes]);
    if (!order?.full) return;
    const onward = order.codes[order.codes.indexOf(next) + 1];
    if (!onward) return;
    following.add(onward);
  }
  if (following.size === 1) return following.values().next().value;
}

function onwardStop(train: TrainPosition, schedule?: StopOrders): string | undefined {
  const next = train.nextStationCode;
  if (!next || !schedule || next === train.destinationCode || serviceDay(train) !== schedule.date)
    return;
  const id = train.type === "commuter" ? train.tripId : train.trainCode;
  if (!id || !train.type) return;
  const trips = schedule.trips[train.type + ":" + id];
  if (!trips) return;
  const order = resolveStopOrder(train, trips);
  if (!order) return agreedLeg(train, trips, next);
  return order.codes[order.codes.indexOf(next) + 1];
}

function estimatedHeading(
  train: TrainPosition,
  points: ReadonlyMap<string, Coordinate | undefined>,
  schedule?: StopOrders,
): number | undefined {
  const stop = points.get(train.nextStationCode ?? "");
  const approach = stop && bearing(train, stop, 50);
  if (approach !== undefined) return approach;
  const onward = points.get(onwardStop(train, schedule) ?? "");
  return onward && bearing(train, onward, 50);
}

// Retain just the last observation per visible train. Repainting a selection
// must not discard measured motion or turn a station estimate into a measurement.
export function createHeadingTracker(): Track {
  let previous = new Map<string, Observation>();
  return (trains, stations, schedule) => {
    const points = new Map(stations.map((s) => [s.code, s.point]));
    const next = new Map<string, Observation>();
    const headings = new Map<string, number>();
    for (const train of trains) {
      const measured = movement(previous.get(train.id), train);
      next.set(train.id, { train, movement: measured });
      const heading = measured ?? estimatedHeading(train, points, schedule);
      if (heading !== undefined) headings.set(train.id, heading);
    }
    previous = next;
    return headings;
  };
}
