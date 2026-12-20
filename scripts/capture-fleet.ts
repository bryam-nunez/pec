import { appendFileSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { fleetParser } from "../app/backend/operators/ingestion/pure/fleet-parser.ts";
import { openFleetStream } from "../app/backend/operators/railway/effectful/provider/implementations/http.ts";

async function capture(minutes: number): Promise<void> {
  const signal = AbortSignal.timeout(minutes * 60_000);
  const stream = await openFleetStream(signal);
  mkdirSync("recordings", { recursive: true });
  const path = `recordings/fleet-${minutes}m-${Date.now()}.ndjson`;
  const partial = path + ".partial";
  writeFileSync(partial, "", { flag: "wx" });
  let count = 0;
  const feed = fleetParser((snapshot) => {
    appendFileSync(partial, JSON.stringify(snapshot) + "\n");
    count += 1;
    console.log(snapshot.updatedAt, snapshot.trains.length, "trains");
  });
  try {
    for await (const chunk of stream) {
      feed(chunk);
    }
    throw new Error("SSE stream closed before the capture deadline");
  } catch (error) {
    if (!signal.aborted || error !== signal.reason) throw error;
  }
  if (count === 0) throw new Error("Received no fleet snapshots");
  renameSync(partial, path);
  console.log(`Saved ${count} snapshots to ${path}`);
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { minutes: { type: "string", default: "5" } } });
  const minutes = Number(values.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes * 60_000 > 2 ** 31 - 1) {
    throw new Error("Expected a positive whole number of minutes within the Node timer limit");
  }
  await capture(minutes);
}
