import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { modelOptions, verifyModel } from "./model";
import { answerChat } from "./chat";

const tab = {
  provider: "openai",
  model: "test",
  name: "Test",
  token: "tab-token",
  url: "https://provider.example/v1/",
};
const send = vi.fn<typeof fetch>();
const signal = new AbortController().signal;

beforeEach(() => {
  vi.stubEnv("PEC_AI_URL", "");
  vi.stubEnv("PEC_AI_ALLOWED_URLS", "");
  vi.stubGlobal("fetch", send);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  send.mockReset();
});

test("a fresh installation accepts a complete tab profile for testing and chat", async () => {
  expect(modelOptions()).toEqual({ endpoints: [], customUrl: true });
  send.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "OK" } }] }));
  expect(await verifyModel(tab, signal)).toBe("connected");
  expect(send).toHaveBeenCalledWith(
    "https://provider.example/v1/chat/completions",
    expect.objectContaining({ redirect: "error" }),
  );
  send.mockResolvedValueOnce(
    new Response("data: [DONE]\n\n", { headers: { "Content-Type": "text/event-stream" } }),
  );
  const result = await answerChat({ connection: tab, question: "Hello", history: [] }, signal);
  if (!("stream" in result)) throw new Error("Missing stream");
  await new Response(result.stream).text();
  expect(send).toHaveBeenCalledTimes(2);
  for (const [, init] of send.mock.calls) expect(init).toHaveProperty("dispatcher");
  expect(send.mock.calls[1][1]).toMatchObject({ redirect: "error" });
});

test.each([
  "http://provider.example",
  "https://127.0.0.1",
  "https://[::1]",
  "https://localhost",
  "https://user@provider.example",
  "https://provider.example/v1?q=1",
  "https://provider.example/#foo",
  "https://169.254.169.254",
  "https://10.1.1.1",
])("rejects unsafe tab URL %s", async (url) => {
  const connection = { ...tab, url };
  expect(await verifyModel(connection, signal)).toBe("invalid");
  expect(await answerChat({ connection, question: "Hello", history: [] }, signal)).toEqual({
    status: "invalid",
  });
  expect(send).not.toHaveBeenCalled();
});

test("invalid server restrictions never enable free entry", async () => {
  vi.stubEnv("PEC_AI_ALLOWED_URLS", "http://invalid");
  expect(modelOptions().customUrl).not.toBe(true);
  expect(await verifyModel(tab, signal)).toBe("invalid");
});

test("Anthropic accepts a tab URL on a fresh instance", async () => {
  send.mockResolvedValueOnce(Response.json({ content: [{ type: "text", text: "OK" }] }));
  expect(await verifyModel({ ...tab, provider: "anthropic" }, signal)).toBe("connected");
  expect(send.mock.calls[0][0]).toBe("https://provider.example/v1/messages");
  expect(send.mock.calls[0][1]).toHaveProperty("dispatcher");
});
