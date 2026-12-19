import { readFile } from "node:fs/promises";
import { recording, serving, skipFleet } from "./app/config/fleet";
import { currentFleet } from "./app/backend/pipelines/current-fleet";
import { playRecording, runLive } from "./app/backend/pipelines/fleet-source";

const host = globalThis as typeof globalThis & { pecSource?: AbortController };

export function register(): void {
  if (host.pecSource || skipFleet) return;
  const file = recording;
  if (file !== undefined && !file.endsWith(".ndjson"))
    throw new Error("Choose a completed .ndjson recording");
  const controller = new AbortController();
  host.pecSource = controller;
  const { signal } = controller;
  console.info("[fleet] starting", file ? "recording" : "live stream");
  const source = file
    ? readFile(file, "utf8").then((text) => playRecording(currentFleet, text, signal))
    : runLive(currentFleet, signal);
  void source.catch((error: unknown) => {
    if (!signal.aborted)
      console.error(
        "[fleet] source failed",
        error instanceof Error ? error.message.slice(0, 200) : "unknown error",
      );
  });
}

// Production loads the server entry before dispatching its first request.
if (serving) register();
