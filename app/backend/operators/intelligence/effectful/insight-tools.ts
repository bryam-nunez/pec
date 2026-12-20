import { Schema } from "effect";
import { Tool } from "effect/ai";
import { selectTrain, nearbyTrains } from "../../../../interfaces/chat-map";
import { trendReport } from "../../../../interfaces/fleet-history";
import { noticeReport } from "../../../../interfaces/notices";
import { references } from "../pure/guide";
import { procedureTopic } from "../pure/procedures";
export const insightTools = [
  Tool.make("nearby_trains", {
    description:
      "Show trains currently around a city or station, e.g. Madrid. Use 25 km unless specified. The tab computes distances.",
    parameters: nearbyTrains,
    success: nearbyTrains,
  }),
  Tool.make("select_train", {
    description:
      "Open a train card on this map by exact public train number, including leading zeros.",
    parameters: selectTrain,
    success: selectTrain,
  }),
  Tool.make("get_delay_trend", {
    description:
      "Network delay counts over the last 2 to 60 feed minutes. Disclose missing minutes and recording status.",
    parameters: Schema.Struct({
      minutes: Schema.Int.check(Schema.isBetween({ minimum: 2, maximum: 60 })),
    }),
    success: trendReport,
  }),
  Tool.make("get_notices", {
    description:
      "Official Renfe Cercanías alerts by keyword, stop or route code. Empty query for all. Up to eight excerpts. Other services are outside coverage.",
    parameters: Schema.Struct({ query: Schema.String.check(Schema.isMaxLength(120)) }),
    success: noticeReport,
  }),
  Tool.make("get_procedure", {
    description: "Renfe passenger guidance for delay claims or accessibility assistance only.",
    parameters: Schema.Struct({ topic: procedureTopic }),
    success: references,
  }),
] as const;
