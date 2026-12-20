import { measured, timed } from "@/app/backend/runtime/monitoring";
import { modelOptions, verifyModel } from "@/app/backend/runtime/model";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export function GET(): Response {
  return measured("model", () => handleGET());
}
function handleGET(): Response {
  return Response.json(modelOptions(), { headers });
}

export function POST(request: Request): Promise<Response> {
  return timed("model", () => handlePOST(request));
}
async function handlePOST(request: Request): Promise<Response> {
  if (
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("x-pec-action") !== "test-model" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return Response.json({ status: "invalid" }, { status: 403, headers });
  }
  try {
    const input: unknown = await request.json();
    const status = await verifyModel(input, request.signal);
    return Response.json({ status }, { headers });
  } catch {
    return Response.json({ status: "invalid" }, { status: 400, headers });
  }
}
