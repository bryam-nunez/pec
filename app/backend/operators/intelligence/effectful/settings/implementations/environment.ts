import { providerUrl } from "@/app/interfaces/model";
import { Effect, Option } from "effect";
import { decodeConnection, type Settings } from "../service";

export function readSettings(env: NodeJS.ProcessEnv): Settings {
  if (!env.PEC_AI_URL?.trim() && !env.PEC_AI_ALLOWED_URLS?.trim()) {
    return { options: { endpoints: [], customUrl: true } };
  }
  const url = providerUrl(env.PEC_AI_URL ?? "");
  const urls = [url ?? "", ...(env.PEC_AI_ALLOWED_URLS ?? "").split(",")];
  const endpoints = [...new Set(urls.flatMap((entry) => providerUrl(entry) ?? []))];
  const server = Option.getOrUndefined(
    decodeConnection({
      url,
      provider: env.PEC_AI_PROVIDER,
      model: env.PEC_AI_MODEL,
      name: env.PEC_AI_NAME,
      token: env.PEC_AI_TOKEN,
    }),
  );
  if (!server) return { options: { endpoints } };
  const { provider, model, name } = server;
  return { server, options: { endpoints, server: { provider, url: server.url, model, name } } };
}

export const environment = Effect.sync(() => readSettings(process.env));
