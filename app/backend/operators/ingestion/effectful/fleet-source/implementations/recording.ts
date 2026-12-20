import { readFile } from "node:fs/promises";
import { Effect, Stream } from "effect";
import { replayFleet } from "./replay-fleet";
import { FleetSourceError, type FleetReport } from "../service";

export function recordedReports(file: string): Stream.Stream<FleetReport, Error> {
  const recording = Effect.tryPromise({
    try: (signal) => readFile(file, { encoding: "utf8", signal }),
    catch: (cause) => new FleetSourceError({ message: "Cannot read fleet recording", cause }),
  });
  return Stream.unwrap(Effect.map(recording, (text) => replayFleet(text)));
}
