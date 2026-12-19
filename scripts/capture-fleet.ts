import { appendFileSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { DateTime, Schema } from "effect";
import { Sse } from "effect/encoding";
import { FleetSnapshot, TrainPosition } from "../app/interfaces/fleet.ts";

const endpoint = "https://radardetrenes.com/api/v1/fleet/stream?type=all";

const decodeSnapshot = Schema.decodeUnknownSync(FleetSnapshot);

// Never interpret a provider timestamp in the recorder's local timezone.
const timestamp = Schema.String.check(
  Schema.isPattern(/T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/),
).pipe(Schema.decodeTo(Schema.DateTimeUtcFromString));

const report = Schema.Struct({
  ...TrainPosition.fields,
  observedAt: timestamp,
}).pipe(Schema.encodeKeys({ observedAt: "timestamp" }));

const decode = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      updatedAt: timestamp,
      trains: Schema.Array(report),
    }),
  ),
);

export function fleetParser(save: (snapshot: FleetSnapshot) => void): (chunk: string) => void {
  const parser = Sse.makeParser((event) => {
    if (event._tag !== "Event" || event.event !== "fleet") return;
    const fleet = decode(event.data);
    save(
      decodeSnapshot({
        updatedAt: DateTime.formatIso(fleet.updatedAt),
        trains: fleet.trains.map((train) => ({
          ...train,
          observedAt: DateTime.formatIso(train.observedAt),
        })),
      }),
    );
  });
  return (chunk: string) => {
    const error = parser.feed(chunk);
    if (error) throw error;
  };
}

async function capture(minutes: number): Promise<void> {
  const signal = AbortSignal.timeout(minutes * 60_000);
  const response = await fetch(endpoint, { signal, headers: { Accept: "text/event-stream" } });
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get("content-type")?.startsWith("text/event-stream")
  ) {
    throw new Error(`Expected an SSE stream, received HTTP ${response.status}`);
  }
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
    for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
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
