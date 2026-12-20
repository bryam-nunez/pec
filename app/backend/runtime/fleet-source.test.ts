import { Effect } from "effect";
import { expect, test, vi } from "vite-plus/test";
import { RailwayError } from "../operators/railway/effectful/provider/service";
import { makeCurrentFleet } from "../operators/ingestion/effectful/current-fleet/implementations/memory";
import { liveReports } from "../operators/ingestion/effectful/fleet-source/implementations/live";
import { replayFleet } from "../operators/ingestion/effectful/fleet-source/implementations/replay-fleet";
import { runSource } from "./fleet-source";

const snapshot = { updatedAt: "2026-12-19T13:00:00.000Z", trains: [] };

test("a broken feed reconnects, resets backoff on a report and clears on EOF", async () => {
  const fleet = Effect.runSync(makeCurrentFleet);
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
  await runSource(fleet, liveReports(controller.signal, open, pause), new AbortController().signal);
  expect(open).toHaveBeenCalledTimes(2);
  expect(delays).toEqual([97000, 5000]);
  expect(Effect.runSync(fleet.current)).toBeNull();
});

test("recorded playback finishes with the last snapshot for late passengers", async () => {
  const fleet = Effect.runSync(makeCurrentFleet);
  await runSource(fleet, replayFleet(JSON.stringify(snapshot)), new AbortController().signal);
  expect(Effect.runSync(fleet.current)).toEqual(snapshot);
});

test("a single chunk can publish multiple snapshots before the disconnect", async () => {
  const fleet = Effect.runSync(makeCurrentFleet);
  const later = { ...snapshot, updatedAt: "2026-12-19T13:00:01.000Z" };
  const publish = vi.spyOn(fleet, "publish");
  const controller = new AbortController();
  const open = async (): Promise<ReadableStream<string>> =>
    new ReadableStream({
      start(stream): void {
        stream.enqueue(
          [snapshot, later]
            .map((item) => "event: fleet\ndata: " + JSON.stringify(item) + "\n\n")
            .join(""),
        );
        stream.close();
      },
    });
  const reports = liveReports(controller.signal, open, async () => controller.abort());
  await runSource(fleet, reports, new AbortController().signal);
  expect(publish.mock.calls).toEqual([[snapshot], [later]]);
  expect(Effect.runSync(fleet.current)).toBeNull();
});
