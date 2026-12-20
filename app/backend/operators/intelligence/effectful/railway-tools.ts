import { insightTools } from "./insight-tools";
import { passengerTools } from "./passenger-tools";
import { Schema } from "effect";
import { numberReport } from "../pure/number";
import { lineReport } from "../pure/line";
import { distributionReport } from "../pure/distribution";
import { destinationReport } from "../pure/destinations";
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

const byNumber = Tool.make("find_train", {
  description:
    "Look up one exact public train number, preserving leading zeros. Return up to ten matches. If multiple match, ask which route.",
  parameters: Schema.Struct({
    trainCode: Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(40)),
  }),
  success: numberReport,
});
const lineDelays = Tool.make("get_line_delays", {
  description:
    "Summarize delays for the attached line label across the network. The same label may span regions.",
  success: lineReport,
});
const distribution = Tool.make("get_delay_distribution", {
  description:
    "Count all trains in each delay band on the map, including unknown delays. Ignores filters.",
  success: distributionReport,
});
const destinations = Tool.make("get_delayed_destinations", {
  description:
    "Find shared destinations of two or more late trains. Top ten by late count. This does not establish an incident, shared cause or trend.",
  success: destinationReport,
});
export const railwayTools = Toolkit.make(
  ...passengerTools,
  ...insightTools,
  delays,
  train,
  station,
  byNumber,
  lineDelays,
  distribution,
  destinations,
);
export type RailwayHandlers = Tool.HandlersFor<typeof railwayTools.tools>;
