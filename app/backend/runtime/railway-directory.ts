import { Effect } from "effect";
import {
  directory,
  type directoryQuery,
  type directoryReport,
} from "../../interfaces/railway-directory";
import { currentFleet } from "./fleet";
import { recording } from "./settings";
import { stationCatalog } from "./stations";
const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });
export function searchRailway(
  input: typeof directoryQuery.Type,
): Effect.Effect<typeof directoryReport.Type> {
  return Effect.flatMap(currentFleet.current, (fleet) => {
    if (!fleet) return Effect.succeed(directory(input, [], null, false));
    const day = madrid.format(Date.parse(fleet.updatedAt));
    return Effect.map(stationCatalog(day), (stations) =>
      directory(input, stations, fleet, recording !== undefined),
    );
  });
}
