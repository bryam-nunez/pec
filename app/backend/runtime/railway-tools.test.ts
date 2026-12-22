import { railwayData } from "./railway";
import { Effect } from "effect";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { currentFleet } from "./fleet";
import { answerChat } from "./chat";

const updatedAt = "2026-12-20T12:00:00Z";
const train = { observedAt: updatedAt, latitude: 40, longitude: -3, fixSource: "synthetic" };
const base = "https://provider.example/v1";
const requests = vi.fn<typeof fetch>();
const name = "get_train_delays";

beforeEach(() => {
  vi.stubGlobal("fetch", requests);
  vi.stubEnv("PEC_AI_ALLOWED_URLS", base);
});
afterEach(async () => {
  await Effect.runPromise(currentFleet.disconnect);
  vi.restoreAllMocks();
  requests.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function openai(call: boolean, toolName = name, args = "{}"): Response {
  const delta = call
    ? {
        tool_calls: [
          {
            index: 0,
            id: "call_1",
            type: "function",
            function: { name: toolName, arguments: args },
          },
        ],
      }
    : { content: "Train T-2 is 17 minutes late." };
  const frame = {
    id: "c",
    created: 1,
    model: "test",
    choices: [{ index: 0, delta, finish_reason: call ? "tool_calls" : "stop" }],
  };
  return new Response("data: " + JSON.stringify(frame) + "\n\n[DONE]\n\n", {
    headers: { "Content-Type": "text/event-stream" },
  });
}

function anthropic(call: boolean): Response {
  const message = {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "test",
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage: { input_tokens: 2, output_tokens: 0 },
  };
  const block = call
    ? { type: "tool_use", id: "call_1", name, input: {} }
    : { type: "text", text: "" };
  const delta = call
    ? { type: "input_json_delta", partial_json: "{}" }
    : { type: "text_delta", text: "Train T-2 is 17 minutes late." };
  const frames = [
    { type: "message_start", message },
    { type: "content_block_start", index: 0, content_block: block },
    { type: "content_block_delta", index: 0, delta },
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: call ? "tool_use" : "end_turn", stop_sequence: null },
      usage: { output_tokens: 2 },
    },
    { type: "message_stop" },
  ];
  return new Response(
    frames.map((f) => "event: " + f.type + "\ndata: " + JSON.stringify(f) + "\n\n").join(""),
    { headers: { "Content-Type": "text/event-stream" } },
  );
}

async function ask(provider: string, selection?: { kind: string; key: string }): Promise<string> {
  const input = {
    connection: { provider, url: base, model: "test", token: "dummy", name: "test" },
    history: [],
    selection,
    question: "Which trains are running late?",
  };
  const result = await answerChat(input, new AbortController().signal);
  if (!("stream" in result)) throw new Error("Missing stream");
  return new Response(result.stream).text();
}

test.each(["openai", "anthropic"])(
  "%s reads delays locally and only streams the final answer",
  async (provider) => {
    const trains = [0, 17, null, -1].map((delayMinutes, i) => ({
      ...train,
      id: "internal-" + i,
      trainCode: "T-" + (i + 1),
      delayMinutes,
    }));
    await Effect.runPromise(currentFleet.publish({ updatedAt, trains }));
    const frame = provider === "openai" ? openai : anthropic;
    requests.mockResolvedValueOnce(frame(true)).mockResolvedValueOnce(frame(false));
    const result = await ask(provider);
    expect(requests).toHaveBeenCalledTimes(2);
    for (const [target] of requests.mock.calls)
      expect(new Request(target).url).toBe(
        base + (provider === "openai" ? "/chat/completions" : "/messages"),
      );
    const first = await new Response(requests.mock.calls[0][1]?.body).text();
    expect(first).toContain(name);
    expect(first).not.toContain("T-2");
    const second = await new Response(requests.mock.calls[1][1]?.body).text();
    expect(second).toContain("T-2");
    expect(second).toContain("17");
    expect(second).not.toMatch(/internal-|latitude|T-[134]/);
    const usage = provider === "anthropic" ? '{"tokens":4}\n' : "";
    expect(result).toBe(
      usage + '{"delta":"Train T-2 is 17 minutes late."}\n' + usage + '{"done":true}\n',
    );
  },
);

test("stops a repeated tool request without fabricating a completed reply", async () => {
  requests.mockImplementation(async () => openai(true));
  expect(await ask("openai")).toBe("");
  expect(requests).toHaveBeenCalledTimes(2);
});

test("an unknown tool cannot issue a request or trigger another model round", async () => {
  requests.mockResolvedValueOnce(openai(true, "fetch_url"));
  expect(await ask("openai")).toBe("");
  expect(requests).toHaveBeenCalledTimes(1);
});

test("uses the attached ID for stops even when train numbers match", async () => {
  const trains = ["North", "South"].map((destinationName, i) => ({
    ...train,
    id: "internal-" + i,
    trainCode: "X2",
    destinationName,
    delayMinutes: null,
  }));
  await Effect.runPromise(currentFleet.publish({ updatedAt, trains }));
  const journey = vi
    .spyOn(railwayData.chat, "journey")
    .mockImplementation((live) => Effect.succeed({ live, itinerary: null }));
  requests
    .mockResolvedValueOnce(openai(true, "get_selected_train"))
    .mockResolvedValueOnce(openai(false));
  await ask("openai", { kind: "train", key: "internal-1" });
  expect(journey).toHaveBeenCalledWith(trains[1], "stops");
  const body = await new Response(requests.mock.calls[1][1]?.body).text();
  expect(body).toContain("South");
  expect(body).not.toMatch(/internal-|North/);
});

test.each([undefined, "expired"])("does not substitute another train for %s", async (key) => {
  requests
    .mockResolvedValueOnce(openai(true, "get_selected_train"))
    .mockResolvedValueOnce(openai(false));
  await ask("openai", key ? { kind: "train", key } : undefined);
  const body = await new Response(requests.mock.calls[1][1]?.body).text();
  expect(body).toContain(key ? "unavailable" : "no-selection");
});

test("simultaneous station questions see only their own next-stop reports", async () => {
  const trains = ["AAA", "BBB"].map((nextStationCode, i) => ({
    ...train,
    id: "private-" + i,
    trainCode: "train-" + i,
    nextStationCode,
    delayMinutes: i,
  }));
  await Effect.runPromise(currentFleet.publish({ updatedAt, trains }));
  const replies: string[] = [];
  requests.mockImplementation(async (_, init) => {
    const body = await new Response(init?.body).text();
    if (!body.includes('"role":"tool"')) return openai(true, "get_station_trains");
    replies.push(body);
    return openai(false);
  });
  await Promise.all(["AAA", "BBB"].map((key) => ask("openai", { kind: "station", key })));
  expect(requests).toHaveBeenCalledTimes(4);
  expect(
    replies.map((body) => body.match(/train-\d/g)?.join() ?? "").sort((a, b) => a.localeCompare(b)),
  ).toEqual(["train-0", "train-1"]);
});

test("keeps a partial timetable distinct from the train's live destination", async () => {
  const live = {
    ...train,
    id: "internal",
    trainCode: "X",
    destinationName: "East",
    delayMinutes: 7,
  };
  await Effect.runPromise(currentFleet.publish({ updatedAt, trains: [live] }));
  vi.spyOn(railwayData.chat, "journey").mockImplementation(() =>
    Effect.succeed({
      live,
      itinerary: {
        coverage: "prefix",
        scheduledFor: "2026-12-20",
        detail: {
          trainCode: "X",
          originCode: "A",
          destinationCode: "B",
          stops: [{ stationCode: "B", stationName: "Midway" }],
        },
      },
    }),
  );
  requests
    .mockResolvedValueOnce(openai(true, "get_selected_train"))
    .mockResolvedValueOnce(openai(false));
  await ask("openai", { kind: "train", key: "internal" });
  const body = await new Response(requests.mock.calls[1][1]?.body).text();
  expect(body).toContain("prefix");
  expect(body).toContain("Midway");
  expect(body).toContain("East");
});

test("the model can look up an explicit public number without receiving internal IDs", async () => {
  const trains = [
    { ...train, id: "internal", trainCode: "017", delayMinutes: 4, destinationName: "Lake" },
  ];
  await Effect.runPromise(currentFleet.publish({ updatedAt, trains }));
  requests
    .mockResolvedValueOnce(openai(true, "find_train", JSON.stringify({ trainCode: "017" })))
    .mockResolvedValueOnce(openai(false));
  await ask("openai");
  expect(requests).toHaveBeenCalledTimes(2);
  const body = await new Response(requests.mock.calls[1][1]?.body).text();
  expect(body).toContain("Lake");
  expect(body).not.toContain("internal");
});

test.each([
  ["set_map_view", { view: "on_time" }, '"map":"on_time"'],
  ["set_map_view", { view: "1_5" }, '"map":"1_5"'],
  ["inspect_map", { inspect: "Line" }, '"inspect":"Line"'],
  [
    "configure_map",
    { mode: "replace", items: [{ field: "Service", value: "AVE" }] },
    '"value":"AVE"',
  ],
  ["set_map_view", { view: "late" }, '"map":"late"'],
  ["search_guide", { query: "maps implementation" }, "How PEC implements maps"],
  ["get_procedure", { topic: "delay_claim" }, "renfe.com"],
  ["nearby_trains", { place: "Barcelona", radiusKm: 25, lateOnly: true }, '"lateOnly":true'],
  ["select_train", { trainCode: "05668" }, '"trainCode":"05668"'],
  ["search_guide", { query: "scheduled stops" }, "docs/railway-data.md"],
  ["get_delay_alerts", {}, "unavailable"],
] as const)("runs %s through the approved handlers", async (tool, args, expected) => {
  requests
    .mockResolvedValueOnce(openai(true, tool, JSON.stringify(args)))
    .mockResolvedValueOnce(openai(false));
  const text = await ask("openai");
  expect(requests).toHaveBeenCalledTimes(tool === "nearby_trains" ? 1 : 2);
  const output =
    tool === "get_delay_alerts" ? await new Response(requests.mock.calls[1][1]?.body).text() : text;
  expect(output).toContain(expected);
  expect(text).toContain('"done":true');
});

test("two distinct tool rounds produce one final reply", async () => {
  requests
    .mockResolvedValueOnce(openai(true))
    .mockResolvedValueOnce(openai(true, "get_delay_trend", '{"minutes":5}'))
    .mockResolvedValueOnce(openai(false));
  const text = await ask("openai");
  expect(requests).toHaveBeenCalledTimes(3);
  expect(text.match(/"done":true/g)).toHaveLength(1);
});

test("Trenalia requires fresh discovery per answer and credits the source", async () => {
  const evidence = { data: "{}", partial: false, ageMs: 0, source: "Trenalia" };
  const lookup = vi.spyOn(railwayData.chat, "trenalia");
  lookup.mockReturnValue(Effect.succeed({ ...evidence, status: "available" }));
  const args = '{"tool":"get_collision_alerts","parameters":[]}';
  requests
    .mockResolvedValueOnce(openai(true, "discover_trenalia", '{"query":"collision alerts"}'))
    .mockResolvedValueOnce(openai(true, "call_trenalia", args))
    .mockResolvedValueOnce(openai(false));
  expect(await ask("openai")).toContain('"sources":["Trenalia"]');
  requests
    .mockResolvedValueOnce(openai(true, "call_trenalia", args))
    .mockResolvedValueOnce(openai(false));
  expect(await ask("openai")).toContain('"done":true');
  expect(lookup).toHaveBeenCalledTimes(1);
});
