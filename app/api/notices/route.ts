import { noticeResponse } from "@/app/backend/runtime/notices";
export const dynamic = "force-dynamic";
export function GET(request: Request): Promise<Response> {
  return noticeResponse(request);
}
