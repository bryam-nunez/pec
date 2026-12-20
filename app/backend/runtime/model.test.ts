import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { modelOptions, verifyModel } from "./model";

const url = "https://provider.example/v1";
const tab = { provider: "anthropic", url, name: "custom", model: "tab-model", token: "tab-token" };
const fetchModel = vi.fn<typeof fetch>();
function check(input: unknown): ReturnType<typeof verifyModel> {
  return verifyModel(input, new AbortController().signal);
}

beforeEach(() => {
  vi.stubEnv("PEC_AI_URL", url + "/");
  vi.stubEnv("PEC_AI_TOKEN", "test-secret");
  vi.stubEnv("PEC_AI_MODEL", "server-model");
  vi.stubEnv("PEC_AI_NAME", "display");
  vi.stubEnv("PEC_AI_PROVIDER", "openai");
  vi.stubEnv("PEC_AI_ALLOWED_URLS", "http://unsafe.example,https://user:pass@bad.example");
  vi.stubGlobal("fetch", fetchModel);
});
afterEach(() => {
  fetchModel.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("exposes only public settings and probes the exact server model", async () => {
  expect(modelOptions()).toEqual({
    endpoints: [url],
    server: { provider: "openai", name: "display", model: "server-model", url },
  });
  fetchModel.mockResolvedValue(Response.json({ choices: [{ message: { content: "OK" } }] }));
  expect(await check("server")).toBe("connected");
  expect(fetchModel).toHaveBeenCalledWith(
    url + "/chat/completions",
    expect.objectContaining({
      redirect: "error",
      method: "POST",
      headers: { Authorization: "Bearer test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "server-model",
        max_tokens: 32,
        messages: [{ role: "user", content: "Reply with OK." }],
      }),
    }),
  );
});

test("Anthropic uses only the tab token, never its draft or the server credentials", async () => {
  fetchModel.mockResolvedValue(Response.json({ content: [{ type: "text", text: "OK" }] }));
  expect(await check({ ...tab, draft: "private" })).toBe("connected");
  const [address, options] = fetchModel.mock.calls[0];
  expect(address).toBe(url + "/messages");
  expect(options?.headers).toEqual({
    "x-api-key": "tab-token",
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
  });
  expect(options?.body).toContain("tab-model");
  expect(options?.body).not.toContain("private");
  expect(modelOptions().server?.model).toBe("server-model");
});

test("rejects unapproved endpoints and partial overrides before sending", async () => {
  for (const input of [
    { ...tab, url: url + ".other" },
    { ...tab, token: "" },
    { ...tab, provider: "other" },
    { ...tab, token: undefined },
  ]) {
    expect(await check(input)).toBe("invalid");
  }
  vi.stubEnv("PEC_AI_TOKEN", "");
  expect(await check("server")).toBe("invalid");
  expect(modelOptions()).toEqual({ endpoints: [url] });
  expect(fetchModel).not.toHaveBeenCalled();
});

test.each([
  [401, "unauthorized"],
  [429, "limited"],
  [500, "unavailable"],
  [200, "unavailable"],
] as const)("returns only a safe status for HTTP %i with no answer", async (status, expected) => {
  fetchModel.mockResolvedValue(Response.json({ error: "private provider details" }, { status }));
  expect(await check("server")).toBe(expected);
  expect(fetchModel).toHaveBeenCalledTimes(1);
});

test("network failures never return raw error details", async () => {
  fetchModel.mockRejectedValue(new Error("private provider details"));
  expect(await check("server")).toBe("unavailable");
});
