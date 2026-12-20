import { mapView } from "./chat-map";
import { Schema } from "effect";
import { connection } from "./model";

export const historyLimit = 8;
export const questionLimit = 4000;
const question = Schema.NonEmptyString.check(
  Schema.isMaxLength(questionLimit),
  Schema.isPattern(/\S/),
);
export const answerLimit = 16000;
export const chatAnswer = Schema.Struct({
  answer: Schema.NonEmptyString.check(Schema.isMaxLength(answerLimit), Schema.isPattern(/\S/)),
});
const turn = Schema.Struct({ question, ...chatAnswer.fields });
export const chatInput = Schema.Struct({
  language: Schema.optional(Schema.Literals(["en", "es"])),
  selection: Schema.optional(
    Schema.Struct({
      kind: Schema.Literals(["train", "station", "line", "notice"]),
      key: Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(512)),
    }),
  ),
  connection: Schema.Union([Schema.Literal("server"), connection]),
  history: Schema.Array(turn).check(Schema.isMaxLength(historyLimit)),
  question,
});
export type ChatInput = typeof chatInput.Type;
export type Turn = typeof turn.Type;
export const chatEvent = Schema.Union([
  Schema.Struct({ map: mapView }),
  Schema.Struct({ tokens: Schema.Int }),
  Schema.Struct({ sources: Schema.Array(Schema.String) }),
  Schema.Struct({ delta: Schema.String }),
  Schema.Struct({ done: Schema.Literal(true) }),
]);
export type ChatEvent = typeof chatEvent.Type;
export type ChatResult =
  | { stream: ReadableStream<Uint8Array> }
  | { status: "invalid" | "unavailable" };
