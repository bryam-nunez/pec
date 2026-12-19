import { Data, Effect } from "effect";
import { FetchHttpClient, HttpClient, type HttpClientResponse } from "effect/http";

const baseUrl = "https://radardetrenes.com/api/v1";

export type Endpoint = "route" | "stops";
export type Lookup = (endpoint: Endpoint, id: string) => Effect.Effect<unknown, RailwayError>;

export class RailwayError extends Data.TaggedError("RailwayError")<{
  reason: "busy" | "timeout" | "invalid" | "network" | "http";
  status?: number;
  retryAfterMs?: number;
}> {}

// An open event stream must never occupy the worker for short JSON requests.
export async function openFleetStream(signal: AbortSignal): Promise<ReadableStream<string>> {
  const response = await fetch(`${baseUrl}/fleet/stream?type=all`, {
    signal,
    headers: { Accept: "text/event-stream" },
  });
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get("content-type")?.startsWith("text/event-stream")
  ) {
    await response.body?.cancel();
    throw new Error(`Expected an SSE stream, received HTTP ${response.status}`);
  }
  return response.body.pipeThrough(new TextDecoderStream());
}

function readResponse(
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<unknown, RailwayError> {
  const { status, headers } = response;
  if (status === 429) {
    // RadarDeTrenes specifies Retry-After in seconds. Back off even if it is missing.
    const seconds = Number(headers["retry-after"]);
    const retryAfterMs = Number.isSafeInteger(seconds) && seconds > 0 ? seconds * 1000 : 1000;
    return Effect.fail(new RailwayError({ reason: "http", status, retryAfterMs }));
  }
  if (status !== 200) return Effect.fail(new RailwayError({ reason: "http", status }));
  return response.json.pipe(Effect.mapError(() => new RailwayError({ reason: "invalid" })));
}

export function requestRailway(
  endpoint: Endpoint,
  id: string,
): Effect.Effect<unknown, RailwayError> {
  const url = `${baseUrl}/trains/${encodeURIComponent(id)}/${endpoint}`;
  const request = HttpClient.HttpClient.pipe(
    Effect.map(HttpClient.withScope), // Tie the connection and response body to this lookup.
    Effect.flatMap((client) => client.get(url, { headers: { accept: "application/json" } })), // Run the GET.
    Effect.provide(FetchHttpClient.layer), // Supply the HTTP client for this request.
    Effect.mapError(() => new RailwayError({ reason: "network" })), // Translate transport failures.
    Effect.flatMap(readResponse), // Read the JSON or report the provider status.
    Effect.scoped, // Release the response on success, failure or cancellation.
  );
  return request;
}
