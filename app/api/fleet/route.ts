import { Context, Stream } from "effect";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";

export const dynamic = "force-dynamic";

export function GET(request: Request): Response {
  const events = currentFleet.changes.pipe(
    Stream.map((snapshot) => `data: ${JSON.stringify(snapshot)}\n\n`),
    Stream.encodeText,
  );

  const body = Stream.toReadableStreamWith(events, Context.empty(), { signal: request.signal });
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
