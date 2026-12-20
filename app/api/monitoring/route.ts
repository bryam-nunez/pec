import { metrics } from "@/app/backend/runtime/monitoring";
import { recording } from "@/app/backend/runtime/settings";

export const dynamic = "force-dynamic";
export function GET(request: Request): Response {
  const hours = new URL(request.url).searchParams.get("hours") ?? "1";
  const headers = { "Cache-Control": "no-store" };
  if (!["1", "6", "24"].includes(hours)) return new Response(null, { status: 400, headers });
  return Response.json(metrics.read(Number(hours), recording !== undefined), { headers });
}
