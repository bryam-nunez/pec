import { timed } from "@/app/backend/runtime/monitoring";
import { passengerJourney } from "@/app/backend/runtime/railway";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  return timed("trains", () => handleGET(request, context));
}
async function handleGET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  const view = new URL(request.url).searchParams.get("view") === "path" ? "path" : "stops";
  const result = await passengerJourney(id, view, request.signal);
  return result ? Response.json(result, { headers }) : new Response(null, { status: 404, headers });
}
