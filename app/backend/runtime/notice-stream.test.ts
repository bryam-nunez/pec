import { Clock, Effect, Fiber, Option, Stream } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";
import { shareAlerts, nextDelay } from "./notice-stream";
test("two tabs and a one-shot AI read share polling until the last tab leaves", async () => {
  const calls: number[] = [];
  const read = Effect.map(Clock.currentTimeMillis, (now) => {
    calls.push(now);
    return { feed: Option.some({ header: { timestamp: String(now / 1000) }, entity: [] }), now };
  });
  const program = Effect.gen(function* () {
    const shared = yield* shareAlerts(read);
    expect(calls).toEqual([]);
    const first = yield* Effect.forkChild(Stream.runDrain(shared));
    yield* TestClock.adjust(1000);
    const second = yield* Effect.forkChild(Stream.runDrain(shared));
    yield* TestClock.adjust(1000);
    const ai = yield* Stream.runHead(shared);
    expect(Option.getOrThrow(ai).now).toBe(0);
    yield* Fiber.interrupt(first);
    yield* TestClock.adjust(29000);
    expect(calls).toEqual([0, 30000]);
    yield* Fiber.interrupt(second);
    yield* TestClock.adjust(90000);
    expect(calls).toEqual([0, 30000]);
  });
  await Effect.runPromise(Effect.provide(Effect.scoped(program), TestClock.layer()));
});
test("failed refreshes back off to two minutes and recovery resets the schedule", () => {
  expect([0, 30000, 60000, 120000].map((delay) => nextDelay(delay, false))).toEqual([
    30000, 60000, 120000, 120000,
  ]);
  expect(nextDelay(120000, true)).toBe(30000);
});
