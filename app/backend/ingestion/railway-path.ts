import { Effect } from "effect";
import type { TrainPosition } from "../../interfaces/fleet.ts";
import type { Coordinate, RailPath } from "../../interfaces/rail-path.ts";
import type { RailwayRoute } from "./railway-data.ts";
import type { RailwayError } from "./railway-provider.ts";
import { type LoadTimetable, type RailTrip, railTrip } from "./timetable.ts";

// Local distances only. The timetable study used a 250 m station tolerance.
function distance(a: Coordinate, b: Coordinate): number {
  const scale = Math.cos((a[1] * Math.PI) / 180);
  return 111_195 * Math.hypot((a[0] - b[0]) * scale, a[1] - b[1]);
}

function nearest(line: readonly Coordinate[], station: Coordinate | undefined): number {
  if (!station) return -1;
  let index = -1;
  let best = 250;
  for (const [i, point] of line.entries()) {
    const metres = distance(point, station);
    if (metres <= best) {
      best = metres;
      index = i;
    }
  }
  return index;
}

function localPath({ table, key, scheduled }: RailTrip): RailPath | undefined {
  const id = table.shapeIds?.[key];
  const line = id && table.shapes?.[id];
  const stops = scheduled?.detail?.stops;
  if (!line || !stops || stops.length < 2) return undefined;
  const order = stops.map((stop) => nearest(line, table.coordinates?.[stop.stationCode]));
  return clipShape(line, order);
}

function clipShape(line: readonly Coordinate[], order: number[]): RailPath | undefined {
  const first = order[0];
  const last = order[order.length - 1];
  const direction = Math.sign(last - first);
  if (order.some((at, i) => at < 0 || (i > 0 && (at - order[i - 1]) * direction <= 0)))
    return undefined;
  const section = line.slice(Math.min(first, last), Math.max(first, last) + 1);
  // Reject sparse lines instead of drawing a long straight shortcut.
  if (section.some((point, i) => i > 0 && distance(section[i - 1], point) > 1000)) return undefined;
  if (direction < 0) section.reverse();
  return { source: "timetable", sections: [section], partial: false };
}

function matches(train: TrainPosition, trip: RailTrip, route: RailwayRoute): boolean {
  const codes = route.stops.map((stop) => stop.stationCode);
  if (codes.length < 2 || codes[0] !== train.originCode || codes.at(-1) !== train.destinationCode)
    return false;
  if (train.nextStationCode && !codes.includes(train.nextStationCode)) return false;
  const expected = trip.scheduled?.detail?.stops;
  if (!expected) return true;
  return (
    expected.length === codes.length && expected.every((stop, i) => stop.stationCode === codes[i])
  );
}

function connectedPath(route: RailwayRoute): RailPath | null {
  const { geometry, railSections } = route;
  if (!railSections?.length) return null;
  const sections: Coordinate[][] = [];
  let previousEnd = 0;
  for (const [start, end] of railSections) {
    if (start < previousEnd) return null;
    previousEnd = end;
    sections.push(
      geometry.slice(start, end).map(({ longitude, latitude }) => [longitude, latitude]),
    );
  }
  return {
    source: "provider",
    sections,
    partial: sections.length !== 1 || railSections[0][0] !== 0 || previousEnd !== geometry.length,
    ...(route.stale ? { staleAgeMs: route.ageMs } : {}),
  };
}

export function resolvePath(
  train: TrainPosition,
  load: LoadTimetable,
  fallback: (id: string) => Effect.Effect<RailwayRoute, RailwayError>,
): Effect.Effect<RailPath | null, RailwayError> {
  return railTrip(train, load).pipe(
    Effect.flatMap((trip) => {
      if (!trip) return Effect.succeed(null);
      const local = localPath(trip);
      if (local) return Effect.succeed(local);
      return fallback(train.id).pipe(
        Effect.map((route) => (matches(train, trip, route) ? connectedPath(route) : null)),
      );
    }),
  );
}
