import { Effect, Layer, type Stream } from "effect";
import { recording, skipFleet } from "./settings";
import {
  type CurrentFleet,
  FleetStore,
} from "../operators/ingestion/effectful/current-fleet/service";
import { openFleetStream } from "../operators/railway/effectful/provider/implementations/http";
import {
  FleetSource,
  type FleetReport,
} from "../operators/ingestion/effectful/fleet-source/service";
import { liveReports } from "../operators/ingestion/effectful/fleet-source/implementations/live";
import { recordedReports } from "../operators/ingestion/effectful/fleet-source/implementations/recording";
import { ingestFleet } from "../pipelines/ingest-fleet";
import { currentFleet } from "./fleet";

const host = globalThis as typeof globalThis & { pecSource?: AbortController };

export function runSource(
  fleet: CurrentFleet,
  reports: Stream.Stream<FleetReport, Error>,
  signal: AbortSignal,
): Promise<void> {
  const source = Layer.merge(
    Layer.succeed(FleetSource, { reports }),
    Layer.succeed(FleetStore, fleet),
  );
  return Effect.runPromise(Effect.provide(ingestFleet(FleetStore), source), { signal });
}

export function startFleet(): void {
  if (host.pecSource || skipFleet) return;
  if (recording !== undefined && !recording.endsWith(".ndjson"))
    throw new Error("Choose a completed .ndjson recording");
  const controller = new AbortController();
  host.pecSource = controller;
  const { signal } = controller;
  console.info("[fleet] starting", recording ? "recording" : "live stream");
  const reports = recording ? recordedReports(recording) : liveReports(signal, openFleetStream);
  void runSource(currentFleet, reports, signal).catch((error: unknown) => {
    if (!signal.aborted)
      console.error(
        "[fleet] source failed",
        error instanceof Error ? error.message.slice(0, 200) : "unknown error",
      );
  });
}
