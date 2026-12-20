import { Schema } from "effect";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
import type { Journey } from "@/app/interfaces/journey";
import type { Itinerary } from "@/app/interfaces/itinerary";

const missing = Schema.Struct({ status: Schema.Literals(["unavailable", "no-selection"]) });
const source = Schema.Literals(["live", "recording"]);
export const service = Schema.Struct({
  trainCode: Schema.String,
  service: Schema.NullOr(Schema.String),
  destination: Schema.NullOr(Schema.String),
  delayMinutes: Schema.NullOr(Schema.Int),
  observedAt: Schema.String,
});

export function describe(train: TrainPosition): typeof service.Type {
  return {
    trainCode: train.trainCode,
    service: train.line ?? train.productName ?? null,
    destination: train.destinationName || null,
    delayMinutes: train.delayMinutes,
    observedAt: train.observedAt,
  };
}

const stops = Schema.Struct({
  names: Schema.Array(Schema.String),
  truncated: Schema.Boolean,
  evidence: Schema.Union([
    Schema.Struct({
      scheduledFor: Schema.String,
      coverage: Schema.Literals(["prefix", "suffix", "full"]),
    }),
    Schema.Struct({ ageMs: Schema.Int, stale: Schema.Boolean }),
  ]),
});

function stopList(itinerary: Itinerary | null): typeof stops.Type | null {
  if (!itinerary?.detail || !itinerary.detail.stops.length) return null;
  const list = itinerary.detail.stops;
  return {
    names: list.slice(0, 60).map((stop) => stop.stationName || stop.stationCode),
    truncated: list.length > 60,
    evidence:
      "scheduledFor" in itinerary
        ? { scheduledFor: itinerary.scheduledFor, coverage: itinerary.coverage ?? "full" }
        : { ageMs: itinerary.ageMs, stale: itinerary.stale },
  };
}

export const trainReport = Schema.Union([
  missing,
  Schema.Struct({
    status: source,
    ...service.fields,
    origin: Schema.NullOr(Schema.String),
    nextStop: Schema.NullOr(Schema.String),
    latitude: Schema.Finite,
    longitude: Schema.Finite,
    stops: Schema.NullOr(stops),
  }),
]);

export function selectedTrain(
  journey: Journey | undefined,
  recorded: boolean,
): typeof trainReport.Type {
  if (!journey) return { status: "unavailable" };
  const train = journey.live;
  return {
    status: recorded ? "recording" : "live",
    ...describe(train),
    origin: train.originName || null,
    nextStop: train.nextStationName || null,
    latitude: train.latitude,
    longitude: train.longitude,
    stops: "itinerary" in journey ? stopList(journey.itinerary) : null,
  };
}

export const stationReport = Schema.Union([
  missing,
  Schema.Struct({
    status: source,
    updatedAt: Schema.String,
    total: Schema.Int,
    reportingNextStop: Schema.Array(service),
  }),
]);

export function stationTrains(
  snapshot: FleetSnapshot | null,
  code: string,
  recorded: boolean,
): typeof stationReport.Type {
  if (!snapshot) return { status: "unavailable" };
  const matches = snapshot.trains.filter((train) => train.nextStationCode === code);
  return {
    status: recorded ? "recording" : "live",
    updatedAt: snapshot.updatedAt,
    total: matches.length,
    reportingNextStop: matches.slice(0, 10).map(describe),
  };
}
