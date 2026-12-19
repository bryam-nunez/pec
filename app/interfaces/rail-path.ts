import { Schema } from "effect";

export const Coordinate = Schema.Tuple([
  Schema.Finite.check(Schema.isBetween({ minimum: -180, maximum: 180 })),
  Schema.Finite.check(Schema.isBetween({ minimum: -90, maximum: 90 })),
]);
export type Coordinate = typeof Coordinate.Type;

export const RailPath = Schema.Struct({
  source: Schema.Literals(["timetable", "provider"]),
  partial: Schema.Boolean,
  sections: Schema.Array(Schema.Array(Coordinate).check(Schema.isMinLength(2))).check(
    Schema.isMinLength(1),
  ),
  // Entry i bridges sections i and i+1. Null keeps the straight estimate.
  links: Schema.optionalKey(
    Schema.Array(Schema.NullOr(Schema.Array(Coordinate).check(Schema.isMinLength(2)))),
  ),
  staleAgeMs: Schema.optionalKey(Schema.Int),
});
export type RailPath = typeof RailPath.Type;
