import { Schema } from "effect";

const code = Schema.String.check(Schema.isPattern(/^\d{1,7}$/));
export const trenaliaInput = Schema.Struct({
  tool: Schema.String.check(Schema.isPattern(/^[a-z_]{3,48}$/)),
  train: Schema.optionalKey(code),
  station: Schema.optionalKey(code),
  to: Schema.optionalKey(code),
  days: Schema.optionalKey(Schema.Literals([7, 30, 90])),
  month: Schema.optionalKey(Schema.String.check(Schema.isPattern(/^20\d\d-(0[1-9]|1[0-2])$/))),
  series: Schema.optionalKey(code),
  horizon: Schema.optionalKey(Schema.Int.check(Schema.isBetween({ minimum: 15, maximum: 720 }))),
});
export const trenaliaCall = Schema.Struct({
  tool: trenaliaInput.fields.tool,
  parameters: Schema.Array(
    Schema.Struct({
      field: Schema.Literals(["train", "station", "to", "days", "month", "series", "horizon"]),
      value: Schema.NonEmptyString.check(Schema.isMaxLength(7)),
    }),
  ).check(Schema.isMaxLength(3)),
});
export type TrenaliaInput = typeof trenaliaInput.Type;
export const matches = Schema.Array(
  Schema.Struct({ tool: Schema.String, description: Schema.String, parameters: Schema.String }),
);
export const evidence = Schema.Struct({
  source: Schema.NonEmptyString,
  data: Schema.NonEmptyString,
  partial: Schema.Boolean,
});
export const trenaliaReport = Schema.Union([
  Schema.Struct({ status: Schema.Literal("available"), ...evidence.fields, ageMs: Schema.Finite }),
  Schema.Struct({
    status: Schema.Literals(["unavailable", "recording", "discover-first", "invalid-parameters"]),
  }),
]);
export type TrenaliaReport = typeof trenaliaReport.Type;
