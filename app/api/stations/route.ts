import { loadTimetable } from "@/app/backend/ingestion/timetable";
import { catalog, callsAt } from "@/app/backend/ingestion/stations";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const date = query.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response(null, { status: 400 });
  const table = await loadTimetable(date).catch(() => undefined);
  if (!table || table.date !== date) return new Response(null, { status: 404 });
  const code = query.get("code");
  const data =
    code !== null
      ? callsAt(table, code)
      : query.get("view") === "map"
        ? { stations: catalog(table), date, trips: table.trips }
        : catalog(table);
  return data
    ? Response.json(data, { headers: { "Cache-Control": "private, max-age=60" } })
    : new Response(null, { status: 404 });
}
