import { Effect, type Layer } from "effect";
import {
  railwayTools,
  type RailwayHandlers,
} from "../operators/intelligence/effectful/railway-tools";
import { trainDelays } from "../operators/intelligence/pure/train-delays";
import { selectedTrain, stationTrains } from "../operators/intelligence/pure/selection";
import { JourneyReader } from "../operators/railway/effectful/journey-reader";
import { readJourney } from "../pipelines/read-journey";
import { currentFleet } from "./fleet";
import { recording } from "./settings";
import { railwayData } from "./railway";
import type { ChatInput } from "@/app/interfaces/chat";

const recorded = recording !== undefined;
const missing = Effect.succeed({ status: "no-selection" } as const);

export function railwayHandlers(selection: ChatInput["selection"]): Layer.Layer<RailwayHandlers> {
  return railwayTools.toLayer({
    get_train_delays: () =>
      Effect.map(currentFleet.current, (snapshot) => trainDelays(snapshot, recorded)),
    get_station_trains: () =>
      selection?.kind === "station"
        ? Effect.map(currentFleet.current, (snapshot) =>
            stationTrains(snapshot, selection.key, recorded),
          )
        : missing,
    get_selected_train: () =>
      selection?.kind === "train"
        ? readJourney({ id: selection.key, view: "stops" }).pipe(
            Effect.provideService(JourneyReader, {
              current: currentFleet.current,
              journey: railwayData.chat.journey,
            }), // Supply the shared low-priority reader.
            Effect.map((journey) => selectedTrain(journey, recorded)), // Keep the latest live report even without stops.
          )
        : missing,
  });
}
