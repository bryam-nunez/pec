import { measured } from "@/app/backend/runtime/monitoring";
import { fleetEvents } from "@/app/backend/runtime/fleet";

export const dynamic = "force-dynamic";

export function GET(request: Request): Response {
  return measured("fleet", () => handleGET(request));
}
function handleGET(request: Request): Response {
  const body = fleetEvents(request.signal);
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
