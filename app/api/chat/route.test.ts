import { expect, test } from "vite-plus/test";
import { POST } from "./route";

test("rejects cross-site and malformed messages without echoing or caching content", async () => {
  for (const [site, status] of [
    ["cross-site", 403],
    ["same-origin", 400],
  ] as const) {
    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: {
          "sec-fetch-site": site,
          "x-pec-action": "chat",
          "content-type": "application/json",
        },
        body: '{"question":"private"}',
      }),
    );
    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "invalid" });
  }
});
