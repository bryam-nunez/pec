import { Effect, Option } from "effect";
import { decodeConnection, type Settings } from "../service";

function endpoint(value: string): string[] {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
      return [];
    return [url.href.replace(/\/+$/, "")];
  } catch {
    return [];
  }
}

export function readSettings(env: NodeJS.ProcessEnv): Settings {
  const url = endpoint(env.PEC_AI_URL ?? "").at(0);
  const endpoints = [
    ...new Set([url ?? "", ...(env.PEC_AI_ALLOWED_URLS ?? "").split(",")].flatMap(endpoint)),
  ];
  const server = Option.getOrUndefined(
    decodeConnection({
      url,
      provider: env.PEC_AI_PROVIDER,
      model: env.PEC_AI_MODEL,
      name: env.PEC_AI_NAME || env.PEC_AI_MODEL,
      token: env.PEC_AI_TOKEN,
    }),
  );
  if (!server) return { options: { endpoints } };
  const { provider, model, name } = server;
  return { server, options: { endpoints, server: { provider, url: server.url, model, name } } };
}

export const environment = Effect.sync(() => readSettings(process.env));
