import { setTimeout as sleep } from "node:timers/promises";
import { Stream } from "effect";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { fleetParser } from "../../../pure/fleet-parser";
import { RailwayError } from "../../../../railway/effectful/provider/service";
import { FleetSourceError, type FleetReport } from "../service";

export type OpenStream = (signal: AbortSignal) => Promise<ReadableStream<string>>;

async function* connection(signal: AbortSignal, open: OpenStream): AsyncGenerator<FleetSnapshot> {
  const idle = new AbortController();
  const deadline = setTimeout(() => idle.abort(), 90000);
  try {
    const stream = await open(AbortSignal.any([signal, idle.signal]));
    // One network chunk can complete several SSE events. Publish each in order.
    const pending: FleetSnapshot[] = [];
    const feed = fleetParser((snapshot) => pending.push(snapshot));
    for await (const chunk of stream) {
      feed(chunk);
      for (const snapshot of pending) {
        deadline.refresh();
        yield snapshot;
      }
      pending.length = 0;
    }
  } finally {
    clearTimeout(deadline);
  }
}

async function* reconnect(
  signal: AbortSignal,
  open: OpenStream,
  pause: (ms: number) => Promise<void>,
): AsyncGenerator<FleetReport> {
  let delay = 5000;
  const running = (): boolean => !signal.aborted;
  while (running()) {
    try {
      for await (const report of connection(signal, open)) {
        delay = 5000;
        yield report;
      }
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof RailwayError) delay = Math.max(delay, error.retryAfterMs ?? 0);
      console.warn(
        "Fleet connection interrupted",
        error instanceof Error ? error.name : "unknown error",
      );
    }
    if (signal.aborted) return;
    yield "unavailable";
    console.warn("Reconnecting to fleet in", delay, "ms");
    await pause(delay);
    delay = Math.min(delay * 2, 60000);
  }
}

export function liveReports(
  signal: AbortSignal,
  open: OpenStream,
  pause: (ms: number) => Promise<void> = (ms) => sleep(ms, undefined, { signal }),
): Stream.Stream<FleetReport, Error> {
  return Stream.fromAsyncIterable(
    reconnect(signal, open, pause),
    (cause) => new FleetSourceError({ message: "Fleet stream stopped", cause }),
  );
}
