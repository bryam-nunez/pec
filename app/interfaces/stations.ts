import type { TrainPosition } from "./fleet";
import type { StopOrders } from "./stop-order";
import type { Coordinate } from "./rail-path";
import { serviceDay } from "./journey";

export type Station = { code: string; name: string; point?: Coordinate };
export type StationMap = StopOrders & { stations: Station[] };
export type Call = {
  key: string;
  origin: string;
  destination: string;
  from: string;
  to: string;
  arrival: string;
  departure: string;
  unique: boolean;
  codes: readonly string[];
};

export function liveService(
  call: Call,
  trains: readonly TrainPosition[],
  date: string,
): TrainPosition | undefined {
  if (!call.unique) return;
  const matches = trains.filter((train) => {
    const id = train.type === "commuter" ? train.tripId : train.trainCode;
    return (
      id &&
      train.type + ":" + id === call.key &&
      train.originCode === call.origin &&
      train.destinationCode === call.destination &&
      serviceDay(train) === date &&
      (!train.nextStationCode || call.codes.includes(train.nextStationCode))
    );
  });
  return matches.length === 1 ? matches[0] : undefined;
}
