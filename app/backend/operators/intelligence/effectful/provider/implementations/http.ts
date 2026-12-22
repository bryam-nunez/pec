import { Effect, Schema } from "effect";
import { modelTransport } from "./public-http";
import type { ResolvedConnection } from "../service";
import type { CheckResult } from "@/app/interfaces/model";

export type Protocol = {
  path: string;
  headers: Record<string, string>;
  valid: (body: unknown) => boolean;
};

async function result(response: Response, protocol: Protocol): Promise<CheckResult> {
  if (!response.ok) {
    await response.body?.cancel();
    if ([401, 403].includes(response.status)) return "unauthorized";
    return response.status === 429 ? "limited" : "unavailable";
  }
  return protocol.valid(await response.json()) ? "connected" : "unavailable";
}

export function probe(
  { url, model, publicOnly }: ResolvedConnection,
  protocol: Protocol,
): Effect.Effect<CheckResult> {
  const request = Effect.tryPromise({
    try: async (signal) => {
      const response = await fetch(url + protocol.path, {
        ...modelTransport(publicOnly),
        method: "POST",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
        headers: { "Content-Type": "application/json", ...protocol.headers },
        body: JSON.stringify({
          model,
          max_tokens: 32,
          messages: [{ role: "user", content: "Reply with OK." }],
        }),
      });
      return result(response, protocol);
    },
    catch: () => "unavailable" as const,
  });
  return Effect.orElseSucceed(request, () => "unavailable" as const);
}

export const validText = Schema.String.check(Schema.isPattern(/\S/));
