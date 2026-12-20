import { Schema } from "effect";
import type { Probe } from "../../service";
import { probe, validText } from "../http";

const valid = Schema.is(
  Schema.Struct({
    content: Schema.NonEmptyArray(Schema.Struct({ type: Schema.Literal("text"), text: validText })),
  }),
);

export const anthropic: Probe = (connection) =>
  probe(connection, {
    path: "/messages",
    headers: { "x-api-key": connection.token, "anthropic-version": "2023-06-01" },
    valid,
  });
