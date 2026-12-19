import { readFile } from "node:fs/promises";
import { Effect } from "effect";
import { fleetParser } from "../app/backend/ingestion/fleet-parser.ts";
import { loadTimetable, railTrip } from "../app/backend/ingestion/timetable.ts";
import { localPath } from "../app/backend/ingestion/timetable-path.ts";
import type { TrainPosition } from "../app/interfaces/fleet.ts";

// Keep the original sample and denominator fixed. A missing journey must not
// improve coverage by removing its gaps from the count.
const input = await readFile("recordings/journey-study-20261219/all.json", "utf8");
const commuters: TrainPosition[] = [];
const parse = fleetParser(({ trains }) => {
  commuters.push(...trains.filter((train) => train.type === "commuter"));
});
parse("event: fleet\ndata: " + input.trim().replaceAll("\n", "\ndata: ") + "\n\n");

let gaps = 0;
let estimates = 0;
for (const train of commuters) {
  const trip = await Effect.runPromise(railTrip(train, loadTimetable));
  const path = trip && (await localPath(trip));
  if (!path) continue;
  const count = path.sections.length - 1;
  const resolved = path.links?.filter(Boolean).length ?? 0;
  gaps += count;
  estimates += resolved;
  if (resolved < count) console.log(train.id, count - resolved, "unresolved");
}

if (commuters.length !== 231 || gaps !== 1213) {
  throw new Error(`Sample changed. Found ${commuters.length} commuter reports and ${gaps} gaps.`);
}
const coverage = (100 * estimates) / gaps;
console.log(`${estimates}/${gaps} internal gaps have railway estimates (${coverage.toFixed(2)}%).`);
if (estimates < 1209) process.exitCode = 1;
