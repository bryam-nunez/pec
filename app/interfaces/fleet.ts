import { DateTime, Option, Schema } from "effect";

const Identifier = Schema.NonEmptyString.check(Schema.isTrimmed());

// Round-trip to reject impossible dates that a parser might roll into the next month.
const UtcTimestamp = Schema.String.check(
  Schema.makeFilter(
    (value) => {
      const instant = DateTime.make(value);
      if (Option.isNone(instant)) return false;
      const iso = DateTime.formatIso(instant.value);
      return value === iso || value === iso.replace(".000Z", "Z");
    },
    { expected: "a UTC timestamp with second or millisecond precision" },
  ),
);

export const TrainPosition = Schema.Struct({
  id: Identifier,
  trainCode: Identifier,
  // Earlier recordings omit journey details. Only some services publish a GTFS trip ID.
  type: Schema.optionalKey(Schema.Literals(["commuter", "long_distance"])),
  tripId: Schema.optionalKey(Identifier),
  originCode: Schema.optionalKey(Identifier),
  originName: Schema.optionalKey(Schema.Trim),
  destinationCode: Schema.optionalKey(Identifier),
  destinationName: Schema.optionalKey(Schema.Trim),
  nextStationCode: Schema.optionalKey(Identifier),
  nextStationName: Schema.optionalKey(Schema.Trim),
  latitude: Schema.Finite.check(Schema.isBetween({ minimum: -90, maximum: 90 })),
  longitude: Schema.Finite.check(Schema.isBetween({ minimum: -180, maximum: 180 })),
  observedAt: UtcTimestamp,
  fixSource: Identifier,
  delayMinutes: Schema.NullOr(Schema.Int),
});

export type TrainPosition = typeof TrainPosition.Type;

export const FleetSnapshot = Schema.Struct({
  updatedAt: UtcTimestamp,
  trains: Schema.Array(TrainPosition).check(
    Schema.makeFilter((trains) => new Set(trains.map((train) => train.id)).size === trains.length, {
      expected: "a unique id for each train in the snapshot",
    }),
  ),
});

export type FleetSnapshot = typeof FleetSnapshot.Type;
