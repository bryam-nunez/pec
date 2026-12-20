import { Schema } from "effect";

const identifier = Schema.NonEmptyString.check(Schema.isTrimmed());
export const MapFilter = Schema.Struct({
  field: Schema.Literals([
    "Service",
    "Line",
    "Delay",
    "Origin",
    "Destination",
    "Status",
    "Station",
  ]),
  value: Schema.NonEmptyString,
  label: Schema.optionalKey(Schema.String),
});
export type MapFilter = typeof MapFilter.Type;

// Commands carry identifiers. Only the receiving tab can supply the actual map data.
export const MapCommand = Schema.Union([
  Schema.Struct({ type: Schema.Literal("setFilters"), filters: Schema.Array(MapFilter) }),
  Schema.Struct({ type: Schema.Literal("focusStation"), code: identifier }),
  Schema.Struct({ type: Schema.Literal("selectStation"), code: identifier }),
  Schema.Struct({ type: Schema.Literal("selectTrain"), id: identifier }),
  Schema.Struct({ type: Schema.Literal("reset") }),
]);
export type MapCommand = typeof MapCommand.Type;
export const MapCommands = Schema.NonEmptyArray(MapCommand);
