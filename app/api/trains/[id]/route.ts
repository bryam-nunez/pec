import { Effect } from "effect";
import { railwayData } from "@/app/backend/ingestion/railway-data";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { journeyKey } from "@/app/interfaces/journey";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

function current(id: string): TrainPosition | undefined {
  return Effect.runSync(currentFleet.current)?.trains.find((train) => train.id === id);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  const train = current(id);
  if (!train) return new Response(null, { status: 404, headers });
  const view = new URL(request.url).searchParams.get("view") === "path" ? "path" : "stops";
  const result = await Effect.runPromise(railwayData.passenger.journey(train, view), {
    signal: request.signal,
  });
  // A queued request may finish after another fleet event.
  const live = current(id);
  if (!live) return new Response(null, { status: 404, headers });
  if (journeyKey(live) !== journeyKey(train)) {
    return Response.json(view === "path" ? { live, path: null } : { live, itinerary: null }, {
      headers,
    });
  }
  return Response.json({ ...result, live }, { headers });
}
