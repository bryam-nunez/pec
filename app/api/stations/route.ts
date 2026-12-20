import { timed } from "@/app/backend/runtime/monitoring";
import { readStations } from "@/app/backend/runtime/stations";

export const dynamic = "force-dynamic";

export function GET(request: Request): Promise<Response> {
  return timed("stations", () => handleGET(request));
}
async function handleGET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const date = query.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response(null, { status: 400 });
  const data = await readStations(date, query.get("code"), query.get("view") === "map");
  return data
    ? Response.json(data, { headers: { "Cache-Control": "private, max-age=60" } })
    : new Response(null, { status: 404 });
}
