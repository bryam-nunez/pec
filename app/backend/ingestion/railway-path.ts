import { Effect } from "effect";
import type { TrainPosition } from "../../interfaces/fleet.ts";
import type { Coordinate, RailPath } from "../../interfaces/rail-path.ts";
import type { RailwayRoute } from "./railway-data.ts";
import { localPath } from "./timetable-path.ts";
import { estimateLinks } from "./railway-links.ts";
import type { RailwayError } from "./railway-provider.ts";
import { type LoadTimetable, type RailTrip, railTrip } from "./timetable.ts";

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
      if (local) return Effect.promise(() => local);
      return fallback(train.id).pipe(
        Effect.flatMap((route) => {
          const path = matches(train, trip, route) ? connectedPath(route) : null;
          return path
            ? Effect.promise(() => estimateLinks(path, trip, route))
            : Effect.succeed(null);
        }),
      );
    }),
  );
}
