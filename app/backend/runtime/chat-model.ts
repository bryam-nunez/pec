import { fetchCompletion } from "../operators/intelligence/effectful/provider/implementations/openai/stream";

import type { ResolvedConnection } from "../operators/intelligence/effectful/provider/service";
import { modelTransport } from "../operators/intelligence/effectful/provider/implementations/public-http";

import { Layer, Redacted } from "effect";
import type { Connection } from "@/app/interfaces/model";
import type { LanguageModel } from "effect/ai";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { AnthropicClient, AnthropicLanguageModel } from "@effect/ai-anthropic";
import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai-compat";

export function languageModel({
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

export type { ResolvedConnection };
export function modelFetch(connection: ResolvedConnection): typeof fetch {
  const send = connection.provider === "openai" ? fetchCompletion : fetch;
  return (input, init) => send(input, { ...init, ...modelTransport(connection.publicOnly) });
}
