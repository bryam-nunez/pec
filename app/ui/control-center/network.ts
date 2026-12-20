import type { MapFilter } from "@/app/interfaces/map-command";
import type { TrainPosition } from "@/app/interfaces/fleet";
import type { Station } from "@/app/interfaces/stations";

export const bands = [
  ["On time or early", "#00857c", 0],
  ["1–5 min", "#facc15", 5],
  ["6–15 min", "#fb923c", 15],
  ["16–30 min", "#ef4444", 30],
  ["Over 30 min", "#881337", Infinity],
  ["Unknown", "#94a3b8", Infinity],
] as const;
export function band(minutes: number | null): number {
  return minutes === null ? 5 : bands.findIndex(([, , limit]) => minutes <= limit);
}

export type Field = Exclude<MapFilter["field"], "Station">;
export const runningLate: Filter = { field: "Status", value: "Running late" };
export type Filter = MapFilter;
export type Trains = readonly TrainPosition[];

const fieldValue: Record<Field, (train: TrainPosition) => string | undefined> = {
  Status: (t) => ((t.delayMinutes ?? 0) > 0 ? runningLate.value : undefined),
  Delay: (t) => bands[band(t.delayMinutes)][0],
  Service: (t) => t.productName || t.type?.replace("_", " "),
  Line: (t) => t.line,
  Origin: (t) => t.originName || t.originCode,
  Destination: (t) => t.destinationName || t.destinationCode,
};

export function options(trains: Trains, field: Field): string[] {
  if (field === "Delay") return bands.map(([label]) => label);
  return [...new Set(trains.map(fieldValue[field]).filter((v) => v !== undefined))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
}
export function filtered(
  trains: Trains,
  filters: Filter[],
  scheduled: ReadonlySet<string> = new Set(),
): Trains {
  if (!filters.length) return trains;
  const groups = Array.from(Map.groupBy(filters, (f) => f.field));
  return trains.filter((train) =>
    groups.every(([field, choices]) =>
      field === "Station"
        ? scheduled.has(train.id) ||
          choices.some(({ value }) =>
            [train.originCode, train.destinationCode, train.nextStationCode].includes(value),
          )
        : choices.some((choice) => choice.value === fieldValue[field](train)),
    ),
  );
}
export function delayCounts(
  trains: Trains,
  filters: Filter[],
  scheduled?: ReadonlySet<string>,
): number[] {
  const counts = bands.map(() => 0);
  const candidates = filtered(
    trains,
    filters.filter((f) => f.field !== "Delay"),
    scheduled,
  );
  for (const train of candidates) counts[band(train.delayMinutes)]++;
  return counts;
}

export function toggle(filters: Filter[], item: Filter): Filter[] {
  const rest = filters.filter((f) => f.field !== item.field || f.value !== item.value);
  return rest.length === filters.length ? [...rest, item] : rest;
}
export type Result =
  | { group: "Stations"; station: Station }
  | { group: "Trains"; train: TrainPosition }
  | { group: "Lines" | "Services" | "Destinations"; filter: Filter };

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]/g, "");
}

// One insertion, deletion, substitution or swapped pair within a word.
function near(word: string, query: string): boolean {
  if (query.length < 4 || Math.abs(word.length - query.length) > 1) return false;
  let i = 0;
  while (i < query.length && word[i] === query[i]) i++;
  const a = word.slice(i),
    b = query.slice(i);
  return (
    a.slice(1) === b ||
    a === b.slice(1) ||
    a.slice(1) === b.slice(1) ||
    (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2))
  );
}

function score(text: string, q: string): number {
  const key = normalize(text);
  if (key === q) return 0;
  if (key.startsWith(q)) return 1;
  if (key.includes(q)) return 2;
  return text.split(/[\s-]/).some((word) => near(normalize(word), q)) ? 3 : 4;
}

export function ranked<T>(
  items: readonly T[],
  q: string,
  labels: (item: T) => string[],
  priority?: (item: T) => boolean,
): T[] {
  return items
    .map((item) => ({
      item,
      rank: priority?.(item) ? -1 : Math.min(...labels(item).map((name) => score(name, q))),
    }))
    .filter((match) => match.rank < 4)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 8)
    .map((match) => match.item);
}

export function matchingStops(term: string, stations: Station[], trains: Trains): Station[] {
  const q = normalize(term);
  if (!q) return [];
  const source = stations.length ? stations : reportedStations(trains);
  return ranked(source, q, (station) => [station.code, station.name]);
}

export function search(query: string, stations: Station[], trains: Trains): Result[] {
  const q = normalize(query);
  if (!q) return [];
  const stationsFound = matchingStops(q, stations, trains).map((station): Result => ({
    group: "Stations",
    station,
  }));
  const exact = (train: TrainPosition): boolean => normalize(train.trainCode) === q;
  const trainsFound = ranked(
    trains,
    q,
    (t) => [
      t.trainCode,
      t.line ?? "",
      t.productName ?? "",
      t.destinationName ?? "",
      [t.line, t.destinationName].join(" "),
    ],
    exact,
  );
  const matches = trainsFound.map((train): Result => ({ group: "Trains", train }));
  const results = trainsFound.some(exact)
    ? [...matches, ...stationsFound]
    : [...stationsFound, ...matches];
  for (const field of ["Line", "Service", "Destination"] as const) {
    for (const value of ranked(options(trains, field), q, (item) => [item]))
      results.push({ group: `${field}s`, filter: { field, value } });
  }
  return results;
}

// Endpoints and next stops remain searchable when the local index is missing.
export function reportedStations(trains: Trains): Station[] {
  const byCode = new Map<string, Station>();
  for (const t of trains) {
    for (const [code, name] of [
      [t.originCode, t.originName],
      [t.destinationCode, t.destinationName],
      [t.nextStationCode, t.nextStationName],
    ]) {
      if (code && name) byCode.set(code, { code, name });
    }
  }
  return [...byCode.values()];
}
