import { setTimeout as sleep } from "node:timers/promises";
import { Effect, Stream } from "effect";
import { fleetParser } from "../ingestion/fleet-parser";
import { railwayData } from "../ingestion/railway-data";
import { RailwayError } from "../ingestion/railway-provider";
import type { currentFleet } from "./current-fleet";
import { replayFleet } from "./replay-fleet";

type Fleet = typeof currentFleet;

export function playRecording(fleet: Fleet, recording: string, signal: AbortSignal): Promise<void> {
  const playback = replayFleet(recording).pipe(
    Stream.runForEach(fleet.publish), // Publish each validated snapshot at its recorded offset.
  );
  return Effect.runPromise(playback, { signal });
}

async function consume(
  fleet: Fleet,
  signal: AbortSignal,
  open: typeof railwayData.openFleetStream,
  onUpdate: () => void,
): Promise<void> {
  const idle = new AbortController();
  const expire = (): void => idle.abort();
  const deadline = setTimeout(expire, 90000);
  try {
    const stream = await open(AbortSignal.any([signal, idle.signal]));
    const feed = fleetParser((snapshot) => {
      Effect.runSync(fleet.publish(snapshot));
      deadline.refresh();
      onUpdate();
    });
    for await (const chunk of stream) feed(chunk);
  } finally {
    clearTimeout(deadline);
  }
}

export async function runLive(
  fleet: Fleet,
  signal: AbortSignal,
  open = railwayData.openFleetStream,
  pause: (ms: number) => Promise<void> = (ms) => sleep(ms, undefined, { signal }),
): Promise<void> {
  let delay = 5000;
  const running = (): boolean => !signal.aborted;
  while (running()) {
    try {
      await consume(fleet, signal, open, () => {
        delay = 5000;
      });
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof RailwayError) delay = Math.max(delay, error.retryAfterMs ?? 0);
      console.warn(
        "Fleet connection interrupted",
        error instanceof Error ? error.name : "unknown error",
      );
    }
    if (signal.aborted) return;
    Effect.runSync(fleet.disconnect);
    console.warn("Reconnecting to fleet in", delay, "ms");
    await pause(delay);
    delay = Math.min(delay * 2, 60000);
  }
}
