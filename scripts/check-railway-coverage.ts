import { readFile } from "node:fs/promises";
import { Effect } from "effect";
import { fleetParser } from "../app/backend/operators/ingestion/pure/fleet-parser.ts";
import { loadTimetable, loadGraph } from "../app/backend/runtime/railway-files.ts";
import { railTrip } from "../app/backend/operators/railway/effectful/timetable.ts";
import { localPath } from "../app/backend/operators/railway/effectful/timetable-path.ts";
import type { TrainPosition } from "../app/interfaces/fleet.ts";

// Keep the original sample and denominator fixed. A missing journey must not
// improve coverage by removing its gaps from the count.
const input = await readFile("recordings/journey-study-20261219/all.json", "utf8");
const commuters: TrainPosition[] = [];
const parse = fleetParser(({ trains }) => {
  commuters.push(...trains.filter((train) => train.type === "commuter"));
});
parse("event: fleet\ndata: " + input.trim().replaceAll("\n", "\ndata: ") + "\n\n");

let complete = 0;
let partial = 0;
let supported = 0;
let additional = 0;
let additionalLinks = 0;
let gaps = 0;
let estimates = 0;
for (const train of commuters) {
  const trip = await Effect.runPromise(railTrip(train, loadTimetable));
  const path = trip && (await localPath(trip, loadGraph));
  if (!path) continue;
  if (path.partial) partial++;
  else complete++;
  const count = path.sections.length - 1;
  const resolved = path.links?.filter(Boolean).length ?? 0;
  // Keep the earlier full-itinerary sample comparable while counting every report above.
  if (trip.scheduled?.coverage) {
    supported++;
    additional += count;
    additionalLinks += resolved;
    continue;
  }
  gaps += count;
  estimates += resolved;
  if (resolved < count) console.log(train.id, count - resolved, "unresolved");
}

console.log(
  commuters.length,
  "commuter reports:",
  complete,
  "continuous,",
  partial,
  "partial,",
  commuters.length - complete - partial,
  "without local geometry",
);
console.log(
  supported,
  "partial itineraries added",
  additionalLinks,
  "estimates across",
  additional,
  "additional gaps",
);
if (commuters.length !== 231 || gaps !== 1213) {
  throw new Error(`Sample changed. Found ${commuters.length} commuter reports and ${gaps} gaps.`);
}
const coverage = (100 * estimates) / gaps;
console.log(`${estimates}/${gaps} internal gaps have railway estimates (${coverage.toFixed(2)}%).`);
if (estimates < 1209 || complete + partial < 197 || supported < 8) process.exitCode = 1;
