import { Schema } from "effect";
import { Coordinate } from "../../../../interfaces/rail-path.ts";

export const Timetable = Schema.Struct({
  railOnly: Schema.Literal(true),
  times: Schema.optionalKey(
    Schema.Record(
      Schema.String,
      Schema.Array(Schema.Array(Schema.Tuple([Schema.String, Schema.String]))),
    ),
  ),
  noticeRoutes: Schema.optionalKey(
    Schema.Record(
      Schema.String,
      Schema.Struct({ label: Schema.String, shapes: Schema.Array(Schema.String) }),
    ),
  ),
  shapes: Schema.optionalKey(Schema.Record(Schema.String, Schema.Array(Coordinate))),
  coordinates: Schema.optionalKey(Schema.Record(Schema.String, Coordinate)),
  shapeIds: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
  date: Schema.NonEmptyString,
  stations: Schema.Record(Schema.String, Schema.NonEmptyString),
  trips: Schema.Record(Schema.String, Schema.Array(Schema.Array(Schema.NonEmptyString))),
});
export type Timetable = typeof Timetable.Type;
