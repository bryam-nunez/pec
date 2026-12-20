import { Clock, Effect, Fiber, Stream } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";
import { replayFleet } from "./fleet-source/implementations/replay-fleet.ts";

const first = '{"updatedAt":"2026-12-16T22:00:00Z","trains":[]}';
const next = '{"updatedAt":"2026-12-16T22:00:20Z","trains":[]}';
const last = '{"updatedAt":"2026-12-16T22:00:25Z","trains":[]}';

test("replays uneven gaps at 10x without changing timestamps or accumulating consumer delays", async () => {
  const events: [number, string][] = [];
  const playback = replayFleet([first, next, last].join("\r\n"), 10).pipe(
    Stream.runForEach((snapshot) =>
      Effect.gen(function* () {
        events.push([yield* Clock.currentTimeMillis, snapshot.updatedAt]);
        yield* Effect.sleep(100);
      }),
    ),
  );
  const program = Effect.gen(function* () {
    const fiber = yield* Effect.forkChild(playback);
    yield* TestClock.adjust(3000);
    yield* Fiber.join(fiber);
  });
  await Effect.runPromise(Effect.provide(program, TestClock.layer()));
  expect(events).toEqual([
    [0, "2026-12-16T22:00:00Z"],
    [2000, "2026-12-16T22:00:20Z"],
    [2500, "2026-12-16T22:00:25Z"],
  ]);
});

test.each([0, -1, Infinity, NaN])("rejects invalid speed %s", async (speed) => {
  await expect(Effect.runPromise(Stream.runDrain(replayFleet(first, speed)))).rejects.toThrow(
    "speed",
  );
});

test.each([
  { recording: "", reason: /JSON/i },
  { recording: first + "\n{}", reason: /updatedAt/ },
  { recording: last + "\n" + first, reason: /out of order/ },
])("rejects a bad recording before playback ($reason)", async ({ recording, reason }) => {
  const firstFrame = Stream.runHead(replayFleet(recording));
  await expect(Effect.runPromise(firstFrame)).rejects.toThrow(reason);
});
