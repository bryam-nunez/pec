import { Schema } from "effect";
import { Coordinate } from "./rail-path";
const unavailable = Schema.Struct({
  status: Schema.Literals(["unavailable", "outdated", "recording"]),
});
const item = Schema.Struct({
  id: Schema.String,
  message: Schema.String,
  stations: Schema.Array(Schema.String),
  lines: Schema.Array(Schema.String),
});
export const board = Schema.Union([
  unavailable,
  Schema.Struct({
    status: Schema.Literal("published"),
    asOf: Schema.String,
    items: Schema.Array(item),
  }),
]);
export type Board = typeof board.Type;
export type BoardItem = typeof item.Type;
export const coverage = Schema.Struct({
  id: Schema.String,
  points: Schema.Array(Coordinate),
  paths: Schema.Array(Schema.Array(Coordinate)),
  missing: Schema.Boolean,
});
export type Coverage = typeof coverage.Type;
