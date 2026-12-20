import { timed } from "@/app/backend/runtime/monitoring";
import { noticeResponse } from "@/app/backend/runtime/notices";
export const dynamic = "force-dynamic";
export function GET(request: Request): Promise<Response> {
  return timed("notices", () => handleGET(request));
}
function handleGET(request: Request): Promise<Response> {
  return noticeResponse(request);
}
