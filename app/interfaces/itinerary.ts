import { Schema } from "effect";

export const Station = {
  stationCode: Schema.NonEmptyString,
  stationName: Schema.optionalKey(Schema.Trim),
};

export const Stops = Schema.Struct({
  detail: Schema.NullOr(
    Schema.Struct({
      trainCode: Schema.NonEmptyString,
      originCode: Schema.NonEmptyString,
      destinationCode: Schema.NonEmptyString,
      stops: Schema.Array(
        Schema.Struct({
          ...Station,
          arrivalTime: Schema.optionalKey(Schema.Int),
          departureTime: Schema.optionalKey(Schema.Int),
        }),
      ),
    }),
  ),
});

export const ProviderItinerary = Schema.Struct({
  ...Stops.fields,
  ageMs: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  stale: Schema.Boolean,
});

export const ScheduledItinerary = Schema.Struct({
  ...Stops.fields,
  scheduledFor: Schema.NonEmptyString,
  coverage: Schema.optionalKey(Schema.Literals(["prefix", "suffix"])),
});

const UnverifiedRail = Schema.Struct({
  detail: Schema.Null,
  reason: Schema.Literal("unverified-rail"),
});

export const Itinerary = Schema.Union([ProviderItinerary, ScheduledItinerary, UnverifiedRail]);
export type Itinerary = typeof Itinerary.Type;
