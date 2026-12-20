import { Schema } from "effect";
import type { Probe } from "../../service";
import { probe, validText } from "../http";

const valid = Schema.is(
  Schema.Struct({
    choices: Schema.NonEmptyArray(
      Schema.Struct({ message: Schema.Struct({ content: validText }) }),
    ),
  }),
);

export const openai: Probe = (connection) =>
  probe(connection, {
    path: "/chat/completions",
    headers: { Authorization: "Bearer " + connection.token },
    valid,
  });
