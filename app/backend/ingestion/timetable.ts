import { readFile, stat } from "node:fs/promises";
import { Effect, Predicate, Schema } from "effect";
import { dedupe } from "effect/Array";
import type { TrainPosition } from "../../interfaces/fleet.ts";
import type { Itinerary, ScheduledItinerary } from "../../interfaces/itinerary.ts";
import { Coordinate } from "../../interfaces/rail-path.ts";
import type { RailwayError } from "./railway-provider.ts";

const Timetable = Schema.Struct({
  railOnly: Schema.Literal(true),
  shapes: Schema.optionalKey(Schema.Record(Schema.String, Schema.Array(Coordinate))),
  coordinates: Schema.optionalKey(Schema.Record(Schema.String, Coordinate)),
  shapeIds: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
  date: Schema.NonEmptyString,
  stations: Schema.Record(Schema.String, Schema.NonEmptyString),
  trips: Schema.Record(Schema.String, Schema.Array(Schema.Array(Schema.NonEmptyString))),
});
type Timetable = typeof Timetable.Type;
export type LoadTimetable = (date: string) => Promise<Timetable | undefined>;
const decode = Schema.decodeUnknownSync(Schema.fromJsonString(Timetable));
const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });

// Share one day's parse across lookups. A replacement file gets a new identity.
export function timetableReader(directory: string): LoadTimetable {
  let cached: { key: string; data: Promise<Timetable> } | undefined;
  return async (date) => {
    const path = directory + "/" + date + ".json";
    const file = await stat(path);
    const key = [date, file.ino, file.mtimeMs].join("/");
    if (cached?.key !== key) cached = { key, data: readFile(path, "utf8").then(decode) };
    return cached.data;
  };
}

export const loadTimetable = timetableReader("timetables");

function occursOnce(codes: readonly string[], code: string): boolean {
  const index = codes.indexOf(code);
  return index >= 0 && index === codes.lastIndexOf(code);
}

function journeySegment(
  records: readonly (readonly string[])[],
  origin: string,
  destination: string,
  next: string | undefined,
): readonly string[] | undefined {
  // Several trip IDs can describe the same stops. Preserve order and repeated visits.
  const candidates = dedupe(records);
  const exact = candidates.filter(
    (codes) => codes.length >= 2 && codes[0] === origin && codes.at(-1) === destination,
  );
  if (exact.length === 1) return exact[0];
  // Never pick a trip, a direction or a repeated station by guessing.
  if (candidates.length !== 1 || !next) return undefined;
  const [codes] = candidates;
  if (!occursOnce(codes, origin) || !occursOnce(codes, destination)) return undefined;
  const start = codes.indexOf(origin);
  const end = codes.indexOf(destination);
  if (start >= end) return undefined;
  return codes.slice(start, end + 1);
}

function findStops(
  train: TrainPosition,
  table: Timetable,
  candidates: readonly (readonly string[])[],
): typeof ScheduledItinerary.Type | undefined {
  const { trainCode, originCode, destinationCode, nextStationCode } = train;
  if (!originCode || !destinationCode) return undefined;
  const codes = journeySegment(candidates, originCode, destinationCode, nextStationCode);
  if (!codes || (nextStationCode && !occursOnce(codes, nextStationCode))) return undefined;
  if (!codes.every((code) => Object.hasOwn(table.stations, code))) return undefined;
  const stops = codes.map((stationCode) => ({
    stationCode,
    stationName: table.stations[stationCode],
  }));
  return {
    scheduledFor: table.date,
    detail: { trainCode, originCode, destinationCode, stops },
  };
}

const unverified = { detail: null, reason: "unverified-rail" } as const;

export type RailTrip = {
  key: string;
  table: Timetable;
  scheduled: typeof ScheduledItinerary.Type | undefined;
};

export function railTrip(
  train: TrainPosition,
  load: LoadTimetable,
): Effect.Effect<RailTrip | undefined> {
  const identifier = train.type === "commuter" ? train.tripId : train.trainCode;
  if (!train.type || !identifier) return Effect.undefined;
  const key = train.type + ":" + identifier;
  const date = madrid.format(Date.parse(train.observedAt));
  return Effect.tryPromise(() => load(date)).pipe(
    Effect.orElseSucceed(() => undefined), // An unreadable index cannot establish rail service.
    Effect.map((table) => {
      const candidates = table?.trips[key];
      if (!table?.railOnly || table.date !== date || !candidates?.length) return undefined;
      return { key, table, scheduled: findStops(train, table, candidates) };
    }),
  );
}

export function resolveItinerary(
  train: TrainPosition,
  load: LoadTimetable,
  fallback: (id: string) => Effect.Effect<Itinerary, RailwayError>,
): Effect.Effect<Itinerary, RailwayError> {
  return railTrip(train, load).pipe(
    Effect.map((trip) => (trip ? trip.scheduled : unverified)),
    Effect.filterOrElse(Predicate.isNotUndefined, () => fallback(train.id)),
  );
}
