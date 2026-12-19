import { Schema } from "effect";
import { TrainPosition } from "./fleet.ts";
import { Itinerary } from "./itinerary.ts";
import { RailPath } from "./rail-path.ts";

// The live report is required. Each enrichment can fail independently.
export const Journey = Schema.Union([
  Schema.Struct({ live: TrainPosition, itinerary: Schema.NullOr(Itinerary) }),
  Schema.Struct({ live: TrainPosition, path: Schema.NullOr(RailPath) }),
]);
export type Journey = typeof Journey.Type;
export type JourneyView = "stops" | "path";

const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });

export function serviceDay(train: TrainPosition): string {
  return madrid.format(Date.parse(train.observedAt));
}

// A movement or delay update keeps the same evidence. A changed journey cannot.
export function journeyKey(train: TrainPosition): string {
  return JSON.stringify([
    train.id,
    train.type,
    train.trainCode,
    train.tripId,
    train.originCode,
    train.destinationCode,
    train.nextStationCode,
    serviceDay(train),
  ]);
}
