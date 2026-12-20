import type { Call, Station, StationMap } from "../../interfaces/stations";
import { Effect } from "effect";
import { TimetableStore } from "../operators/railway/effectful/timetable/service";
import { timetableLayer } from "./railway-files";
import { catalog, callsAt } from "../operators/railway/pure/stations";

export async function readStations(
  date: string,
  code: string | null,
  map: boolean,
): Promise<Station[] | StationMap | Call[] | undefined> {
  const lookup = Effect.flatMap(TimetableStore, ({ load }) => Effect.tryPromise(() => load(date)));
  const table = await Effect.runPromise(
    Effect.provide(
      Effect.orElseSucceed(lookup, () => undefined),
      timetableLayer,
    ),
  );
  if (!table || table.date !== date) return;
  if (code !== null) return callsAt(table, code);
  const stations = catalog(table);
  return map ? { stations, date, trips: table.trips } : stations;
}

export function stationCatalog(date: string): Effect.Effect<Station[]> {
  return Effect.flatMap(TimetableStore, ({ load }) => Effect.tryPromise(() => load(date))).pipe(
    Effect.provide(timetableLayer),
    Effect.map((table) => (table?.date === date ? catalog(table) : [])),
    Effect.orElseSucceed(() => []),
  );
}
