import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";
import { makeRailwayData } from "../../../runtime/railway-services.ts";
import { RailwayError } from "./provider/service";

const train = "ld-03153";
const route = { trainId: train, stops: [], geometry: [] };
const stops = {
  detail: { trainCode: "03153", originCode: "60000", destinationCode: "71801", stops: [] },
};
const offline = new RailwayError({ reason: "network" });

test("both callers reuse fresh data and retry stale stops without resetting their age", async () => {
  const calls: string[] = [];
  const { passenger, chat } = makeRailwayData((endpoint) => {
    calls.push(endpoint);
    if (calls.length === 3) return Effect.fail(offline);
    return Effect.succeed(endpoint === "route" ? route : stops);
  });
  const program = Effect.gen(function* () {
    const read = chat.stops(train);
    yield* read;
    yield* TestClock.adjust(100);
    yield* passenger.route(train);
    yield* TestClock.adjust(59_899);
    expect(yield* passenger.stops(train)).toMatchObject({ stale: false, ageMs: 59_999 });
    yield* TestClock.adjust(1);
    expect(yield* read).toMatchObject({ ...stops, stale: true, ageMs: 60_000 });
    expect(yield* chat.route(train)).toMatchObject({ ...route, stale: false, ageMs: 59_900 });
    yield* TestClock.adjust(200);
    expect(yield* read).toMatchObject({ stale: false, ageMs: 0 });
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(calls).toEqual(["stops", "route", "stops", "stops"]);
});

test.each([
  ["stops", 60_000, 300_000],
  ["route", 21_600_000, 43_200_000],
] as const)("%s fallback expires even during a failed refresh", async (endpoint, fresh, limit) => {
  let first = true;
  const { passenger } = makeRailwayData(() => {
    if (!first) return Effect.delay(Effect.fail(offline), 100);
    first = false;
    return Effect.succeed(endpoint === "route" ? route : stops);
  });
  const read: Effect.Effect<{ stale: boolean; ageMs: number }, RailwayError> =
    passenger[endpoint](train);
  const program = Effect.gen(function* () {
    yield* read;
    yield* TestClock.adjust(fresh);
    const fallback = yield* Effect.forkChild(read);
    yield* TestClock.adjust(100);
    expect(yield* Fiber.join(fallback)).toMatchObject({ stale: true, ageMs: fresh + 100 });
    yield* TestClock.adjust(limit - fresh - 200);
    const expired = yield* Effect.forkChild(Effect.flip(read));
    yield* TestClock.adjust(100);
    expect(yield* Fiber.join(expired)).toBe(offline);
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
});

test("a missing itinerary clears the previous result even if the provider then goes offline", async () => {
  const answers = [Effect.succeed(stops), Effect.succeed({ detail: null })];
  const { chat } = makeRailwayData(() => answers.shift() ?? Effect.fail(offline));
  const program = Effect.gen(function* () {
    yield* chat.stops(train);
    yield* TestClock.adjust(60_000);
    expect(yield* chat.stops(train)).toMatchObject({ detail: null, stale: false });
    yield* TestClock.adjust(200);
    expect(yield* Effect.flip(chat.stops(train))).toBe(offline);
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
});

test.each([
  new RailwayError({ reason: "http", status: 404 }),
  new RailwayError({ reason: "invalid" }),
])("a definitive failure removes the old route ($reason)", async (failure) => {
  const answers = [Effect.succeed(route), Effect.fail(failure)];
  const { chat } = makeRailwayData(() => answers.shift() ?? Effect.fail(offline));
  const program = Effect.gen(function* () {
    yield* chat.route(train);
    yield* TestClock.adjust("6 hours");
    expect(yield* Effect.flip(chat.route(train))).toBe(failure);
    yield* TestClock.adjust(200);
    expect(yield* Effect.flip(chat.route(train))).toBe(offline);
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
});

test("even fresh routes expire at Madrid midnight", async () => {
  const answers = [Effect.succeed(route)];
  const { chat } = makeRailwayData(() => answers.shift() ?? Effect.fail(offline));
  const program = Effect.gen(function* () {
    yield* TestClock.adjust("1379 minutes");
    yield* chat.route(train);
    yield* TestClock.adjust("1 minute");
    expect(yield* Effect.flip(chat.route(train))).toBe(offline);
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
});

test("evicts the oldest route when the 257th train arrives", async () => {
  const { passenger } = makeRailwayData((_, trainId) => Effect.succeed({ ...route, trainId }));
  const program = Effect.gen(function* () {
    for (let i = 0; i <= 256; i++) {
      yield* passenger.route(String(i));
      yield* TestClock.adjust(200);
    }
    expect((yield* passenger.route("1")).ageMs).toBe(51_200);
    expect((yield* passenger.route("0")).ageMs).toBe(0);
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
});
