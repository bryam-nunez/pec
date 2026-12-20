import { expect, test } from "vite-plus/test";
import { GET } from "./route";
import { Schema } from "effect";
import { overviewReport } from "../../interfaces/monitoring";
test("monitoring accepts only supported ranges and never caches the report", async () => {
  const response = GET(new Request("http://localhost/api/monitoring?hours=6"));
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(Schema.is(overviewReport)(await response.json())).toBe(true);
  expect(GET(new Request("http://localhost/api/monitoring?hours=2")).status).toBe(400);
});
