import { Effect, Option } from "effect";
import { publicHost } from "../operators/intelligence/pure/public-address";
import { providerUrl, type CheckResult } from "@/app/interfaces/model";
import {
  ModelSettings,
  decodeConnection,
} from "../operators/intelligence/effectful/settings/service";
import {
  ModelProvider,
  type ResolvedConnection,
} from "../operators/intelligence/effectful/provider/service";

export function resolveConnection(
  input: unknown,
): Effect.Effect<ResolvedConnection | undefined, never, ModelSettings> {
  return Effect.map(ModelSettings, ({ server, options }) => {
    // Server credentials always travel with the original server endpoint and model.
    if (input === "server") return server;
    const custom = Option.getOrUndefined(decodeConnection(input));
    if (!custom || !custom.model.trim()) return undefined;
    const url = providerUrl(custom.url);
    if (!url) return undefined;
    if (!options.customUrl) return options.endpoints.includes(url) ? { ...custom, url } : undefined;
    if (!publicHost(url)) return undefined;
    return { ...custom, url, publicOnly: true };
  });
}

function testConnection(
  connection: ResolvedConnection | undefined,
): Effect.Effect<CheckResult, never, ModelProvider> {
  if (!connection) return Effect.succeed("invalid");
  return Effect.flatMap(ModelProvider, (providers) => providers[connection.provider](connection));
}

export function checkModel(
  input: unknown,
): Effect.Effect<CheckResult, never, ModelSettings | ModelProvider> {
  const check = Effect.succeed(input).pipe(
    Effect.flatMap(resolveConnection), // Read the settings and pass only an approved connection forward.
    Effect.flatMap(testConnection), // Run the provider check and replace credentials with a status.
  );
  return check;
}
