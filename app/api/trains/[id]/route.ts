import { Effect } from "effect";
import { railwayData } from "@/app/backend/ingestion/railway-data";
import type { RailwayError } from "@/app/backend/ingestion/railway-provider";
import type { Itinerary } from "@/app/interfaces/itinerary";
import type { RailPath } from "@/app/interfaces/rail-path";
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

  const { passenger } = railwayData;
  const path = new URL(request.url).searchParams.get("view") === "path";
  const lookup: Effect.Effect<Itinerary | RailPath | null, RailwayError> = path
    ? passenger.path(train)
    : passenger.itinerary(train);
  const result = await Effect.runPromise(Effect.result(lookup), {
    signal: request.signal,
  });
  if (result._tag === "Failure") {
    const status = result.failure.status === 404 ? 404 : 503;
    return new Response(null, { status, headers });
  }
  const detail = result.success && "detail" in result.success ? result.success.detail : null;
  if (detail && detail.trainCode !== train.trainCode) {
    return new Response(null, { status: 502, headers });
  }
  return Response.json(result.success, { headers });
}
