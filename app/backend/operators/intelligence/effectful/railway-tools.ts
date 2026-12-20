import { stationReport, trainReport } from "../pure/selection";
import { Tool, Toolkit } from "effect/ai";
import { delayReport } from "../pure/train-delays";

const delays = Tool.make("get_train_delays", {
  description:
    "Read the latest network-wide fleet snapshot for current delays. Returns the reported late count and up to ten most delayed trains. No map filters or historical data.",
  success: delayReport,
});
const train = Tool.make("get_selected_train", {
  description:
    "Read the attached train position, delay, next stop and optional ordered stop evidence.",
  success: trainReport,
});
const station = Tool.make("get_station_trains", {
  description:
    "Count trains reporting the attached station as their next stop and list up to ten in feed order. No arrival estimates.",
  success: stationReport,
});
export const railwayTools = Toolkit.make(delays, train, station);
export type RailwayHandlers = Tool.HandlersFor<typeof railwayTools.tools>;
