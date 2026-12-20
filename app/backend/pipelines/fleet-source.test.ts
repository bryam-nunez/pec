import { Effect } from "effect";
import { expect, test, vi } from "vite-plus/test";
import { RailwayError } from "../ingestion/railway-provider";
import { makeCurrentFleet } from "./current-fleet";
import { runLive, playRecording } from "./fleet-source";

const snapshot = { updatedAt: "2026-12-19T13:00:00.000Z", trains: [] };

test("a broken feed reconnects, resets backoff on a report and clears on EOF", async () => {
  const fleet = makeCurrentFleet();
  const controller = new AbortController();
  const open = vi.fn<() => Promise<ReadableStream<string>>>(
    async () =>
      new ReadableStream<string>({
        start(s): void {
          s.enqueue("event: fleet\ndata: " + JSON.stringify(snapshot) + "\n\n");
          s.close();
        },
      }),
  );
  const delays: number[] = [];
  const pause = async (ms: number): Promise<void> => {
    delays.push(ms);
    if (delays.length === 2) controller.abort();
  };
  open.mockRejectedValueOnce(
    new RailwayError({ reason: "http", status: 429, retryAfterMs: 97000 }),
  );
  await runLive(fleet, controller.signal, open, pause);
  expect(open).toHaveBeenCalledTimes(2);
  expect(delays).toEqual([97000, 5000]);
  expect(Effect.runSync(fleet.current)).toBeNull();
});

test("recorded playback finishes with the last snapshot for late passengers", async () => {
  const fleet = makeCurrentFleet();
  await playRecording(fleet, JSON.stringify(snapshot), new AbortController().signal);
  expect(Effect.runSync(fleet.current)).toEqual(snapshot);
});
