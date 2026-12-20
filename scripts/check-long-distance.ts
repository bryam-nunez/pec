import { readFile, readdir } from "node:fs/promises";
import { Effect, Schema } from "effect";
import { makeRailwayData } from "../app/backend/runtime/railway-services.ts";
import { FleetSnapshot } from "../app/interfaces/fleet.ts";

// Replay the original responses through the passenger decoder and resolver offline.
const directory = "recordings/ld-study-20261219/";
const files = new Set(await readdir(directory));
const fleet = Schema.decodeSync(Schema.fromJsonString(FleetSnapshot))(
  await readFile(directory + "all.json", "utf8"),
);
const resolved = new Set<string>();
let matched = 0;
let complete = 0;
let saved = 0;
let gaps = 0;
for (const train of fleet.trains) {
  const name = train.id + ".json";
  if (!files.has(name)) continue;
  saved++;
  const raw: unknown = JSON.parse(await readFile(directory + name, "utf8"));
  const service = makeRailwayData(() => Effect.succeed(raw));
  const path = await Effect.runPromise(service.passenger.path(train));
  if (!path) {
    console.log(train.id, "unmatched route");
    continue;
  }
  matched++;
  if (!path.partial) complete++;
  for (let i = 0; i < path.sections.length - 1; i++) {
    gaps++;
    if (path.links?.[i]) resolved.add(train.id + "/" + i);
    else console.log(train.id, "unresolved gap", i);
  }
}
console.log(fleet.trains.length, "reports,", saved, "responses,", matched, "matched routes");
console.log(
  complete,
  "continuous,",
  matched - complete,
  "partial,",
  fleet.trains.length - matched,
  "without matched geometry",
);
console.log(resolved.size + "/" + gaps, "internal gaps follow mapped track");
if (fleet.trains.length !== 108 || saved !== 86 || matched !== 83 || gaps !== 135)
  throw new Error(
    "Long-distance sample changed. Review the denominator before comparing coverage.",
  );
const original = Schema.decodeSync(Schema.fromJsonString(Schema.Array(Schema.String)))(
  await readFile(directory + "baseline.json", "utf8"),
);
if (new Set(original).size !== 70 || original.some((id) => !resolved.has(id)))
  throw new Error("A previously resolved long-distance gap is missing.");
if (resolved.size < 117) process.exitCode = 1;
