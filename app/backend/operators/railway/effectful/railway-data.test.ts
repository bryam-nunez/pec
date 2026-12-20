import { Clock, Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";
import { makeRailwayData } from "../../../runtime/railway-services.ts";
import { type Lookup, RailwayError } from "./provider/service";

function route(trainId: string): unknown {
  return { trainId, stops: [], geometry: [] };
}

test("a passenger joins a chat lookup for the same train while it is running", async () => {
  const calls: string[] = [];
  const service = makeRailwayData((_, id) =>
    Effect.gen(function* () {
      calls.push(id);
      yield* Effect.sleep(500);
      return route(id);
    }),
  );
  const program = Effect.gen(function* () {
    const chat = yield* Effect.forkChild(service.chat.route("ld-03153"));
    yield* TestClock.adjust(100);
    const passenger = yield* Effect.forkChild(service.passenger.route("ld-03153"));
    yield* TestClock.adjust(1000);
    return yield* Fiber.joinAll([chat, passenger]);
  });
  const results = await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(results.map((result) => result.trainId)).toEqual(["ld-03153", "ld-03153"]);
  expect(calls).toEqual(["ld-03153"]);
});

test("shares the rate limits and gives waiting chat a turn after three passenger lookups", async () => {
  const calls: [string, number][] = [];
  const lookup: Lookup = (endpoint, id) =>
    Effect.gen(function* () {
      calls.push([id, yield* Clock.currentTimeMillis]);
      return endpoint === "route" ? route(id) : { detail: null };
    });
  const { chat, passenger } = makeRailwayData(lookup);
  const program = Effect.gen(function* () {
    yield* chat.route("initial");
    const pending = yield* Effect.forkChild(
      Effect.all(
        [
          chat.route("chat"),
          passenger.stops("stops"),
          passenger.route("one"),
          passenger.route("two"),
          passenger.route("three"),
          passenger.route("four"),
        ],
        { concurrency: "unbounded" },
      ),
    );
    yield* TestClock.adjust(2000);
    yield* Fiber.join(pending);
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(calls).toEqual([
    ["initial", 0],
    ["stops", 100],
    ["one", 200],
    ["two", 400],
    ["three", 600],
    ["chat", 800],
    ["four", 1000],
  ]);
});

test("a 429 pauses both callers and the second 429 ends that lookup", async () => {
  const calls: [string, number][] = [];
  const { passenger, chat } = makeRailwayData((_, id) =>
    Effect.gen(function* () {
      calls.push([id, yield* Clock.currentTimeMillis]);
      if (id === "limited") {
        return yield* new RailwayError({ reason: "http", status: 429, retryAfterMs: 2000 });
      }
      return route(id);
    }),
  );
  const program = Effect.gen(function* () {
    const limited = yield* Effect.forkChild(Effect.flip(passenger.stops("limited")));
    yield* TestClock.adjust(500);
    const other = yield* Effect.forkChild(chat.route("other"));
    yield* TestClock.adjust(4500);
    yield* Fiber.join(other);
    return yield* Fiber.join(limited);
  });
  const error = await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(error.status).toBe(429);
  expect(calls).toEqual([
    ["limited", 0],
    ["limited", 2000],
    ["other", 4000],
  ]);
});

test("interrupts abandoned work, skips cancelled jobs and lets another listener finish", async () => {
  const calls: string[] = [];
  const interrupted: string[] = [];
  const delayed: Lookup = (_, id) => {
    const record = Effect.sync(() => interrupted.push(id));
    return Effect.gen(function* () {
      calls.push(id);
      yield* Effect.sleep(1000);
      return route(id);
    }).pipe(Effect.onInterrupt(() => record));
  };
  const { passenger, chat } = makeRailwayData(delayed);
  const program = Effect.gen(function* () {
    const active = yield* Effect.forkChild(passenger.route("active"));
    yield* TestClock.adjust(10);
    const queued = yield* Effect.forkChild(passenger.route("queued"));
    const shared = yield* Effect.forkChild(chat.route("shared"));
    const leaving = yield* Effect.forkChild(passenger.route("shared"));
    yield* TestClock.adjust(10);
    yield* Fiber.interruptAll([queued, leaving, active]);
    yield* TestClock.adjust(1500);
    return yield* Fiber.join(shared);
  });
  const result = await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(result.trainId).toBe("shared");
  expect(calls).toEqual(["active", "shared"]);
  expect(interrupted).toEqual(["active"]);
});

test("chat cannot fill the last eight places and a passenger can promote a queued lookup", async () => {
  const calls: string[] = [];
  const { passenger, chat } = makeRailwayData((_, id) =>
    Effect.sync(() => {
      calls.push(id);
      return route(id);
    }),
  );
  const program = Effect.gen(function* () {
    yield* chat.route("initial");
    const waiting = yield* Effect.forkChild(
      Effect.forEach(
        Array.from({ length: 56 }, (_, n) => String(n)),
        chat.route,
        { concurrency: "unbounded" },
      ),
    );
    yield* TestClock.adjust(20);
    const refused = yield* Effect.flip(chat.route("overflow"));
    const promoted = yield* Effect.forkChild(passenger.route("55"));
    const fresh = yield* Effect.forkChild(passenger.route("fresh"));
    yield* TestClock.adjust(500);
    yield* Fiber.joinAll([promoted, fresh]);
    yield* Fiber.interrupt(waiting);
    return refused;
  });
  const refused = await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(refused.reason).toBe("busy");
  expect(calls).toEqual(["initial", "55", "fresh"]);
});

test("a stalled network request times out and releases the next slot", async () => {
  const { chat, passenger } = makeRailwayData((_, id) =>
    id === "stalled" ? Effect.never : Effect.succeed(route(id)),
  );
  const program = Effect.gen(function* () {
    const stalled = yield* Effect.forkChild(Effect.flip(chat.route("stalled")));
    yield* TestClock.adjust(100);
    const waiting = yield* Effect.forkChild(passenger.route("next"));
    yield* TestClock.adjust(5000);
    return [yield* Fiber.join(stalled), yield* Fiber.join(waiting)] as const;
  });
  const [failure, next] = await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(failure.reason).toBe("timeout");
  expect(next.trainId).toBe("next");
});

test("retain the provider station pin alongside its stop code", async () => {
  const stop = { stationCode: "08240", time: "22:06", latitude: 41.29107, longitude: -4.92356 };
  const api = makeRailwayData(() =>
    Effect.succeed({ trainId: "ld-04909", stops: [stop], geometry: [] }),
  );
  const result = await Effect.runPromise(api.passenger.route("ld-04909"));
  expect(result.stops).toEqual([stop]);
});
