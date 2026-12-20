import { Effect } from "effect";
import type { TrainPosition } from "../../../../interfaces/fleet.ts";
import type { Coordinate, RailPath } from "../../../../interfaces/rail-path.ts";
import type { RailwayRoute } from "./railway-data.ts";
import { localPath } from "./timetable-path.ts";
import { estimateLinks } from "./railway-links.ts";
import type { RailwayError } from "./provider/service.ts";
import type { LoadGraph } from "./track-network/service.ts";
import type { LoadTimetable } from "./timetable/service.ts";
import { type RailTrip, railTrip } from "./timetable.ts";

function matches(train: TrainPosition, trip: RailTrip, route: RailwayRoute): boolean {
  const codes = route.stops.map((stop) => stop.stationCode);
  if (codes.length < 2) return false;
  if (train.nextStationCode && !codes.includes(train.nextStationCode)) return false;
  // A local section already passed the SSE anchor checks. A provider must
  // match that entire section to supply its missing geometry.
  const expected = trip.scheduled?.detail?.stops;
  if (!expected) return codes[0] === train.originCode && codes.at(-1) === train.destinationCode;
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
  tracks: LoadGraph,
  fallback: (id: string) => Effect.Effect<RailwayRoute, RailwayError>,
): Effect.Effect<RailPath | null, RailwayError> {
  return railTrip(train, load).pipe(
    Effect.flatMap((trip) => {
      if (!trip) return Effect.succeed(null);
      const local = localPath(trip, tracks);
      if (local) return Effect.promise(() => local);
      return fallback(train.id).pipe(
        Effect.flatMap((route) => {
          const path = matches(train, trip, route) ? connectedPath(route) : null;
          if (!path) return Effect.succeed(null);
          const supported = trip.scheduled?.coverage ? { ...path, partial: true } : path;
          return Effect.promise(() => estimateLinks(supported, trip, route, tracks));
        }),
      );
    }),
  );
}
