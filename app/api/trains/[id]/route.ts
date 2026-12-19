import { Effect } from "effect";
import { railwayData } from "@/app/backend/ingestion/railway-data";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  const snapshot = Effect.runSync(currentFleet.current);
  const train = snapshot?.trains.find((item) => item.id === id);
  if (!train) return new Response(null, { status: 404, headers });

  const result = await Effect.runPromise(Effect.result(railwayData.passenger.itinerary(train)), {
    signal: request.signal,
  });
  if (result._tag === "Failure") {
    const status = result.failure.status === 404 ? 404 : 503;
    return new Response(null, { status, headers });
  }
  const { detail } = result.success;
  if (detail && detail.trainCode !== train.trainCode) {
    return new Response(null, { status: 502, headers });
  }
  return Response.json(result.success, { headers });
}
