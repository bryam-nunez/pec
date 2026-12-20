import { readFile, stat } from "node:fs/promises";
import { Effect, Predicate, Schema } from "effect";
import { resolveStopOrder } from "../../interfaces/stop-order.ts";
import type { TrainPosition } from "../../interfaces/fleet.ts";
import type { Itinerary, ScheduledItinerary } from "../../interfaces/itinerary.ts";
import { serviceDay } from "../../interfaces/journey.ts";
import { Coordinate } from "../../interfaces/rail-path.ts";
import type { RailwayError } from "./railway-provider.ts";

const Timetable = Schema.Struct({
  railOnly: Schema.Literal(true),
  times: Schema.optionalKey(
    Schema.Record(
      Schema.String,
      Schema.Array(Schema.Array(Schema.Tuple([Schema.String, Schema.String]))),
    ),
  ),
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

function findStops(
  train: TrainPosition,
  table: Timetable,
  candidates: readonly (readonly string[])[],
): typeof ScheduledItinerary.Type | undefined {
  const order = resolveStopOrder(train, candidates);
  if (!order) return undefined;
  const { codes, full } = order;
  const { trainCode, originCode } = train;
  if (!codes.every((code) => Object.hasOwn(table.stations, code))) return undefined;
  const stops = codes.map((stationCode) => ({
    stationCode,
    stationName: table.stations[stationCode],
  }));
  return {
    scheduledFor: table.date,
    ...(full
      ? {}
      : { coverage: codes[0] === originCode ? ("prefix" as const) : ("suffix" as const) }),
    detail: { trainCode, originCode: codes[0], destinationCode: codes[codes.length - 1], stops },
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
  const date = serviceDay(train);
  return Effect.tryPromise(() => load(date)).pipe(
    Effect.orElseSucceed(() => undefined), // An unreadable index cannot establish rail service.
    Effect.map((table) => {
      const candidates = table?.trips[key];
      if (!table?.railOnly || table.date !== date || !candidates?.length) return undefined;
      return { key, table, scheduled: findStops(train, table, candidates) };
    }),
  );
}

// Recheck cached evidence against the current report, including the next stop.
function compatible(train: TrainPosition, result: Itinerary): Itinerary {
  const { detail } = result;
  if (!detail || "scheduledFor" in result) return result;
  const codes = detail.stops.map((stop) => stop.stationCode);
  const agrees =
    detail.trainCode === train.trainCode &&
    detail.originCode === train.originCode &&
    detail.destinationCode === train.destinationCode &&
    codes[0] === train.originCode &&
    codes.at(-1) === train.destinationCode &&
    (!train.nextStationCode || codes.includes(train.nextStationCode));
  return agrees ? result : { ...result, detail: null };
}

export function resolveItinerary(
  train: TrainPosition,
  load: LoadTimetable,
  fallback: (id: string) => Effect.Effect<Itinerary, RailwayError>,
): Effect.Effect<Itinerary, RailwayError> {
  return railTrip(train, load).pipe(
    Effect.map((trip) => (trip ? trip.scheduled : unverified)),
    Effect.filterOrElse(Predicate.isNotUndefined, () => fallback(train.id)),
    Effect.map((result) => compatible(train, result)),
  );
}
