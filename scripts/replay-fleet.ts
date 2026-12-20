import { readFile, readdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import { Console, Effect, Stream } from "effect";
import { replayFleet } from "../app/backend/operators/ingestion/effectful/fleet-source/implementations/replay-fleet.ts";

async function latestRecording(): Promise<string> {
  const files = await readdir("recordings");
  let latest = "";
  let startedAt = 0;
  for (const file of files) {
    const match = /^fleet-\d+m-(\d+)\.ndjson$/.exec(file);
    if (match && Number(match[1]) > startedAt) {
      startedAt = Number(match[1]);
      latest = file;
    }
  }
  if (!latest) throw new Error("No completed recording. Run vp run fleet:capture first.");
  return "recordings/" + latest;
}

const { values } = parseArgs({
  options: { file: { type: "string" }, speed: { type: "string", default: "1" } },
});
const path = values.file ?? (await latestRecording());
if (!path.endsWith(".ndjson")) throw new Error("Choose a completed .ndjson recording");
const recording = await readFile(path, "utf8");
console.log(`Replaying ${path} at ${values.speed}x`);
await Effect.runPromise(
  replayFleet(recording, Number(values.speed)).pipe(
    Stream.runForEach((snapshot) =>
      Console.log(snapshot.updatedAt, snapshot.trains.length, "trains"),
    ),
  ),
);
