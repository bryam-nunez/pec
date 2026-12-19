import { DateTime, Option, Schema, SchemaTransformation } from "effect";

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

// Optional display metadata must never reject a live report.
const optionalLabel = Schema.optionalKey(Schema.Unknown).pipe(
  Schema.decodeTo(
    Schema.optionalKey(Schema.String),
    SchemaTransformation.transformOptional<string, unknown>({
      decode: Option.flatMap((value) =>
        typeof value === "string" && value.trim() ? Option.some(value.trim()) : Option.none(),
      ),
      encode: (value) => value,
    }),
  ),
);

export const TrainPosition = Schema.Struct({
  id: Identifier,
  trainCode: Identifier,
  line: optionalLabel,
  productName: optionalLabel,
  productColor: optionalLabel,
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
