import { Context, Effect, References, Stream, Layer, Redacted, Schema } from "effect";
import type { LanguageModel } from "effect/ai";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { AnthropicClient, AnthropicLanguageModel } from "@effect/ai-anthropic";
import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai-compat";
import { chatInput, type ChatInput, type ChatResult } from "@/app/interfaces/chat";
import { streamAnswer } from "../pipelines/answer-chat";
import { resolveConnection } from "../pipelines/check-model";
import { settings } from "./model";
import { fetchCompletion } from "../operators/intelligence/effectful/provider/implementations/openai/stream";

type Connection = Exclude<ChatInput["connection"], "server">;

function languageModel({
  provider,
  model,
  url,
  token,
}: Connection): Layer.Layer<LanguageModel.LanguageModel> {
  const apiKey = Redacted.make(token);
  const options = { model, config: { max_tokens: 1024 } };
  if (provider === "anthropic") {
    // The adapter adds /v1/messages. PEC accepts already versioned gateway URLs.
    const client = AnthropicClient.layer({
      apiKey,
      apiUrl: url,
      transformClient: HttpClient.mapRequest(HttpClientRequest.setUrl(url + "/messages")),
    });
    return AnthropicLanguageModel.layer(options).pipe(
      Layer.provide(client),
      Layer.provide(FetchHttpClient.layer),
    );
  }
  const client = OpenAiClient.layer({ apiKey, apiUrl: url });
  return OpenAiLanguageModel.layer(options).pipe(
    Layer.provide(client),
    Layer.provide(FetchHttpClient.layer),
  );
}

function reply(input: ChatInput, connection: Connection, signal: AbortSignal): ChatResult {
  const events = streamAnswer(input).pipe(
    Stream.provide(languageModel(connection)),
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
