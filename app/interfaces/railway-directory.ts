import type { Station } from "./stations";
import type { FleetSnapshot } from "./fleet";
import { Schema } from "effect";

export function key(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]/g, "");
}

export function centralStations(place: string, stations: readonly Station[]): Station[] {
  if (
    !/^(madrid(main|central)(train|railway)?(station)?|(main|central)(train|railway)?station(in|of)?madrid)$/.test(
      key(place),
    )
  )
    return [];
  return stations.filter((s) => ["17000", "18000", "60000"].includes(s.code) && s.point);
}

export const directoryQuery = Schema.Struct({
  query: Schema.String.check(Schema.isMaxLength(120)),
  offset: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 10000 })),
});
export const directoryReport = Schema.Struct({
  status: Schema.Literals(["unavailable", "recording", "live"]),
  updatedAt: Schema.NullOr(Schema.String),
  stationsFound: Schema.Int,
  trainsFound: Schema.Int,
  stations: Schema.Array(Schema.Struct({ code: Schema.String, name: Schema.String })),
  trains: Schema.Array(
    Schema.Struct({
      number: Schema.String,
      line: Schema.String,
      origin: Schema.String,
      destination: Schema.String,
      nextStop: Schema.String,
    }),
  ),
});

export function directory(
  input: typeof directoryQuery.Type,
  stations: readonly Station[],
  fleet: FleetSnapshot | null,
  recorded: boolean,
): typeof directoryReport.Type {
  const central = centralStations(input.query, stations);
  const q = central.length ? "madrid" : key(input.query);
  const found = central.length
    ? central
    : stations.filter((s) => s.code === q || key(s.name).includes(q));
  const codes = new Set(found.map((s) => s.code));
  const trains = (fleet?.trains ?? []).filter(
    (t) =>
      [t.originCode, t.destinationCode, t.nextStationCode].some((c) => c && codes.has(c)) ||
      [t.trainCode, t.line, t.productName, t.originName, t.destinationName, t.nextStationName].some(
        (value) => value && key(value).includes(q),
      ),
  );
  return {
    status: fleet ? (recorded ? "recording" : "live") : "unavailable",
    updatedAt: fleet?.updatedAt ?? null,
    stationsFound: found.length,
    trainsFound: trains.length,
    stations: found
      .slice(input.offset, input.offset + 10)
      .map(({ code, name }) => ({ code, name })),
    trains: trains.slice(input.offset, input.offset + 10).map((t) => ({
      number: t.trainCode,
      line: t.line ?? t.productName ?? "",
      origin: t.originName ?? "",
      destination: t.destinationName ?? "",
      nextStop: t.nextStationName ?? "",
    })),
  };
}
