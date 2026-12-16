import { expect, test } from "vite-plus/test";
import { GET } from "./route.ts";

test("GET /api/hello returns the starter greeting", async () => {
  const response = GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ message: "Hello from vinext" });
});
