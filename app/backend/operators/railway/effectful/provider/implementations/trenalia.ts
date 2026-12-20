import { Effect, Schema, Option } from "effect";
import { McpClient, McpProtocol, type McpClientError } from "effect/ai";

import { RailwayError } from "../service";
import { argumentsFor } from "../../../pure/trenalia";
import { summarize } from "../../../pure/trenalia-result";
import { trenaliaInput } from "../../../../../../interfaces/trenalia";

const decode = Schema.decodeUnknownOption(Schema.fromJsonString(trenaliaInput));
export function failure({ reason }: McpClientError.McpClientError): RailwayError {
  if (reason._tag !== "HttpError") return new RailwayError({ reason: "network" });
  const seconds = Number(reason.retryAfter);
  const retryAfterMs = Number.isSafeInteger(seconds) && seconds > 0 ? seconds * 1000 : 3000;
  return new RailwayError({
    reason: "http",
    status: reason.status,
    retryAfterMs: reason.status === 429 ? retryAfterMs : undefined,
  });
}
export const transport = McpClient.http({
  url: "https://trenalia.org/mcp",
  protocol: McpProtocol.v2025_06_18,
  maxMessageBytes: 2000000,
});
export const client = McpClient.make({
  name: "pec",
  version: "0.0.0",
  discoveryLimits: { maxPages: 1, maxItems: 100 },
});
export function requestTrenalia(
  id: string,
): Effect.Effect<unknown, RailwayError, McpClient.McpClient> {
  const input = Option.getOrUndefined(decode(id));
  const args = input && argumentsFor(input);
  const invalid = new RailwayError({ reason: "invalid" });
  if (!input || !args) return Effect.fail(invalid);
  const request = Effect.gen(function* () {
    const client = yield* McpClient.McpClient;
    const tools = yield* client.listTools();
    const tool = tools.find((t) => t.name === input.tool);
    if (!tool || tool.annotations?.readOnlyHint !== true) return yield* invalid;
    const result = yield* client.callTool({ tool, arguments: args });
    const data = result.isError ? undefined : summarize(input.tool, result.structuredContent);
    if (!data) return yield* invalid;
    return data;
  });
  return request.pipe(
    Effect.scoped,
    Effect.mapError((error) => (error instanceof RailwayError ? error : failure(error))),
  );
}
