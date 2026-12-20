import { Effect } from "effect";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { makeRailwayData } from "../../../runtime/railway-services.ts";
import { FetchHttpClient } from "effect/http";
import { type Lookup, RailwayError } from "./provider/service";
import { openFleetStream, requestRailway as request } from "./provider/implementations/http";

const requestRailway: Lookup = (endpoint, id) =>
  endpoint === "trenalia"
    ? Effect.fail(new RailwayError({ reason: "invalid" }))
    : Effect.provide(request(endpoint, id), FetchHttpClient.layer);

afterEach(() => {
  vi.unstubAllGlobals();
});

test("the fleet stream can stay open while both callers share a single HTTP lookup", async () => {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: URL | string) => {
    calls.push(String(url));
    if (calls.length === 1) {
      return new Response(new ReadableStream(), {
        headers: { "content-type": "text/event-stream" },
      });
    }
    return Response.json({ detail: null });
  });
  const stream = await openFleetStream(new AbortController().signal);
  try {
    const train = "c-1052S75517C2";
    const service = makeRailwayData(requestRailway);
    const lookups = [service.chat.stops(train), service.passenger.stops(train)];
    const replies = await Effect.runPromise(Effect.all(lookups, { concurrency: "unbounded" }));
    expect(replies).toEqual(Array(2).fill({ detail: null, stale: false, ageMs: 0 }));
    expect(calls).toEqual([
      "https://radardetrenes.com/api/v1/fleet/stream?type=all",
      "https://radardetrenes.com/api/v1/trains/c-1052S75517C2/stops",
    ]);
  } finally {
    await stream.cancel();
  }
});

test("reads the provider's Retry-After seconds as milliseconds", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(null, {
        status: 429,
        headers: { "Retry-After": "17" },
      }),
  );
  const error = await Effect.runPromise(
    requestRailway("route", "ld-03153").pipe(Effect.asVoid, Effect.flip),
  );
  expect(error).toMatchObject({ reason: "http", status: 429, retryAfterMs: 17000 });
});

test("reports a missing route without inventing a path or retrying", async () => {
  const request = vi.fn<typeof fetch>(async () => new Response(null, { status: 404 }));
  vi.stubGlobal("fetch", request);
  const { passenger } = makeRailwayData(requestRailway);
  const error = await Effect.runPromise(Effect.flip(passenger.route("c-1052S75517C2")));
  expect(error).toMatchObject({ reason: "http", status: 404 });
  expect(request).toHaveBeenCalledTimes(1);
});

test.each([
  { trainId: "another", stops: [], geometry: [] },
  { trainId: "ld-03153", stops: [], geometry: [], railSections: [[0, 5]] },
])("rejects a mismatched train or an invalid connected section", async (body) => {
  vi.stubGlobal("fetch", async () => Response.json(body));
  const { chat } = makeRailwayData(requestRailway);
  const error = await Effect.runPromise(Effect.flip(chat.route("ld-03153")));
  expect(error.reason).toBe("invalid");
});

test("keeps the provider retry delay on a rate-limited fleet connection", async () => {
  vi.stubGlobal(
    "fetch",
    async () => new Response(null, { status: 429, headers: { "retry-after": "97" } }),
  );
  await expect(openFleetStream(new AbortController().signal)).rejects.toMatchObject({
    status: 429,
    retryAfterMs: 97000,
  });
});
