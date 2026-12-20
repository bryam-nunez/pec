import { Context, Effect, References, Stream, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { languageModel } from "./chat-model";
import { railwayHandlers } from "./railway-tools";
import { chatInput, type ChatInput, type ChatResult } from "@/app/interfaces/chat";
import { streamAnswer } from "../pipelines/answer-chat";
import { resolveConnection } from "../pipelines/check-model";
import { settings } from "./model";
import { fetchCompletion } from "../operators/intelligence/effectful/provider/implementations/openai/stream";

type Connection = Exclude<ChatInput["connection"], "server">;

function reply(input: ChatInput, connection: Connection, signal: AbortSignal): ChatResult {
  const events = streamAnswer(input).pipe(
    Stream.provide(languageModel(connection)),
    Stream.provide(railwayHandlers(input.selection)),
    Stream.provideService(
      FetchHttpClient.Fetch,
      connection.provider === "openai" ? fetchCompletion : fetch,
    ),
    Stream.provideService(FetchHttpClient.RequestInit, { redirect: "error", cache: "no-store" }),
    Stream.provideService(References.TracerEnabled, false),
    Stream.catchCause(() => Stream.empty), // EOF without a done event leaves the draft unsent.
    Stream.map((event) => JSON.stringify(event) + "\n"),
    Stream.encodeText,
  );
  return { stream: Stream.toReadableStreamWith(events, Context.empty(), { signal }) };
}

export async function answerChat(input: unknown, signal: AbortSignal): Promise<ChatResult> {
  if (!Schema.is(chatInput)(input)) return { status: "invalid" };
  const connection = await Effect.runPromise(
    Effect.provide(resolveConnection(input.connection), settings),
    { signal },
  );
  if (!connection) return { status: "invalid" };
  return reply(input, connection, AbortSignal.any([signal, AbortSignal.timeout(60000)]));
}
