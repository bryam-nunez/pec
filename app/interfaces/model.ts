import { Schema } from "effect";

const text = Schema.NonEmptyString.check(Schema.isMaxLength(512));
const model = Schema.Struct({
  provider: Schema.Literals(["openai", "anthropic"]),
  url: text,
  model: text,
  name: text.check(Schema.isPattern(/\S/)),
});
export const modelOptions = Schema.Struct({
  server: Schema.optional(model),
  endpoints: Schema.Array(Schema.String),
});
export type ModelOptions = typeof modelOptions.Type;
export const connection = Schema.Struct({
  ...model.fields,
  token: Schema.NonEmptyString.check(Schema.isMaxLength(8192), Schema.isPattern(/^[!-~]+$/)),
});
export type Connection = typeof connection.Type;
export const checkResponse = Schema.Struct({
  status: Schema.Literals(["connected", "invalid", "unauthorized", "limited", "unavailable"]),
});
export type CheckResult = typeof checkResponse.Type.status;
