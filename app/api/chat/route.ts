import { timed } from "@/app/backend/runtime/monitoring";
import { answerChat } from "@/app/backend/runtime/chat";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export function POST(request: Request): Promise<Response> {
  return timed("chat", () => handlePOST(request));
}
async function handlePOST(request: Request): Promise<Response> {
  if (
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("x-pec-action") !== "chat" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return Response.json({ status: "invalid" }, { status: 403, headers });
  }
  try {
    const input: unknown = await request.json();
    const result = await answerChat(input, request.signal);
    if ("stream" in result)
      return new Response(result.stream, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-store, no-transform",
          "X-Accel-Buffering": "no",
        },
      });
    return Response.json(result, { status: result.status === "invalid" ? 400 : 502, headers });
  } catch {
    return Response.json({ status: "invalid" }, { status: 400, headers });
  }
}
