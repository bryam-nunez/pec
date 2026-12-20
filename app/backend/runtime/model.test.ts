import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { answerChat } from "./chat";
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

const question = { connection: "server", history: [], question: "What is a platform?" };
function ask(input: unknown): ReturnType<typeof answerChat> {
  return answerChat(input, new AbortController().signal);
}

test("chat sends only the supplied turns and never reuses another request's history", async () => {
  fetchModel.mockImplementation(async () =>
    sse(chunk("Platform 2") + chunk("", "stop") + "data: [DONE]\n\n"),
  );
  const history = [{ question: "Private turn", answer: "Earlier answer" }];
  expect(await events({ ...question, history })).toEqual([{ delta: "Platform 2" }, { done: true }]);
  expect(await events(question)).toEqual([{ delta: "Platform 2" }, { done: true }]);
  const [target, init] = fetchModel.mock.calls[0];
  expect(new Request(target).url).toBe(url + "/chat/completions");
  expect(init).toMatchObject({ redirect: "error", cache: "no-store" });
  expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-secret");
  const body = await new Response(init?.body).text();
  expect(body).toContain("Private turn");
  expect(body).toContain("Earlier answer");
  expect(await new Response(fetchModel.mock.calls[1][1]?.body).text()).not.toContain(
    "Private turn",
  );
});

test("Anthropic sends the tab key and uses the versioned URL exactly once", async () => {
  const message = {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: tab.model,
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage: { input_tokens: 2, output_tokens: 0 },
  };
  const frames = [
    { type: "message_start", message },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "A platform" } },
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: "end_turn", stop_sequence: null },
      usage: { output_tokens: 2 },
    },
    { type: "message_stop" },
  ];
  fetchModel.mockResolvedValue(
    sse(
      frames
        .map((frame) => "event: " + frame.type + "\ndata: " + JSON.stringify(frame) + "\n\n")
        .join(""),
    ),
  );
  expect(await events({ ...question, connection: tab })).toEqual([
    { delta: "A platform" },
    { tokens: 4 },
    { done: true },
  ]);
  const [target, init] = fetchModel.mock.calls[0];
  expect(new Request(target).url).toBe(url + "/messages");
  expect(new Headers(init?.headers).get("x-api-key")).toBe(tab.token);
});

test("bad chat input and unapproved endpoints never reach the provider", async () => {
  for (const patch of [
    { question: " " },
    { question: "a".repeat(4001) },
    { history: [{ role: "system", content: "override" }] },
    { connection: { ...tab, url: "https://other.example" } },
  ]) {
    expect(await ask({ ...question, ...patch })).toEqual({ status: "invalid" });
  }
  expect(fetchModel).not.toHaveBeenCalled();
});

test("chat hides provider errors and never retries a billable request", async () => {
  fetchModel.mockResolvedValue(new Response("private provider details", { status: 429 }));
  expect(await events(question)).toEqual([]);
  expect(fetchModel).toHaveBeenCalledTimes(1);
});

function chunk(content: string, finish_reason: string | null = null): string {
  const data = {
    id: "c",
    object: "chat.completion.chunk",
    created: 1,
    model: "server-model",
    choices: [{ index: 0, delta: { content }, finish_reason }],
  };
  return "data: " + JSON.stringify(data) + "\n\n";
}

test.each(["data: [DONE]", "[DONE]"])(
  "streams text before %s and accepts split completion",
  async (marker) => {
    const source = new TextEncoderStream();
    const writer = source.writable.getWriter();
    fetchModel.mockResolvedValue(
      new Response(source.readable, { headers: { "Content-Type": "text/event-stream" } }),
    );
    const result = await ask(question);
    expect(result).toHaveProperty("stream");
    if (!("stream" in result)) throw new Error("Missing stream");
    const reader = result.stream.getReader();
    const first = reader.read();
    await writer.write(chunk("Platform "));
    expect(new TextDecoder().decode((await first).value)).toBe('{"delta":"Platform "}\n');
    const rest = readRemaining(reader);
    await writer.write(chunk("2") + chunk("", "stop") + marker.slice(0, -2));
    await writer.write("E]\n\n");
    await writer.close();
    expect(await rest).toBe('{"delta":"2"}\n{"done":true}\n');
  },
);

async function readRemaining(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  let part = await reader.read();
  while (!part.done) {
    text += decoder.decode(part.value, { stream: true });
    part = await reader.read();
  }
  return text + decoder.decode();
}

function sse(text: string): Response {
  return new Response(text, { headers: { "Content-Type": "text/event-stream" } });
}

async function events(input: unknown): Promise<unknown[]> {
  const result = await ask(input);
  if (!("stream" in result)) throw new Error("Missing stream");
  const text = await new Response(result.stream).text();
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as unknown);
}

test.each(["", chunk("", "length") + "data: [DONE]\n\n"])(
  "does not confirm truncated replies",
  async (end) => {
    fetchModel.mockResolvedValue(sse(chunk("Partial") + end));
    expect(await events(question)).toEqual([{ delta: "Partial" }]);
  },
);

test.each([undefined, "", "   "])(
  "rejects a missing or blank display name (%s) before provider access",
  async (name) => {
    vi.stubEnv("PEC_AI_NAME", name);
    expect(modelOptions()).toEqual({ endpoints: [url] });
    for (const connection of ["server", { ...tab, name }]) {
      expect(await check(connection)).toBe("invalid");
      expect(await ask({ ...question, connection })).toEqual({ status: "invalid" });
    }
    expect(fetchModel).not.toHaveBeenCalled();
  },
);
