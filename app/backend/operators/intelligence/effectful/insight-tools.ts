import { patternReport } from "../pure/notice-patterns";
import { directoryReport, directoryQuery } from "../../../../interfaces/railway-directory";
import { period, historyReport } from "../../../../interfaces/punctuality";
import { Schema } from "effect";
import { Tool } from "effect/ai";
import { selectTrain, nearbyTrains, rankTrains } from "../../../../interfaces/chat-map";
import { trendReport } from "../../../../interfaces/fleet-history";
import { noticeReport } from "../../../../interfaces/notices";
import { references } from "../pure/guide";
import { procedureTopic } from "../pure/procedures";
export const insightTools = [
  Tool.make("analyze_notices", {
    description:
      "Find patterns across ALL active official Renfe Cercanías notices. Counts of overlapping keyword topics, repeated stations and example IDs. No search terms or selection required.",
    success: patternReport,
  }),
  Tool.make("search_railway", {
    description:
      "List current trains and local stations. Query by station, city, train number, line or empty string for all. Offset 0 for first page, 10 for next. Matches reported endpoints or next stops, not proximity. No map changes.",
    parameters: directoryQuery,
    success: directoryReport,
  }),
  Tool.make("rank_trains", {
    description:
      "Which train is furthest, farthest, closest or nearest to a place? Rank the entire fleet by straight-line distance without a radius or filter. Use count 1 for a single train.",
    parameters: rankTrains,
    success: rankTrains,
  }),
  Tool.make("nearby_trains", {
    description:
      "Count and show live trains in or near a city or station. For late or delayed trains set lateOnly true. Use the city name directly and a default radius of 25 km. The map computes the final result.",
    parameters: nearbyTrains,
    success: nearbyTrains,
  }),
  Tool.make("select_train", {
    description:
      "Open a train card on this map by exact public train number, including leading zeros.",
    parameters: selectTrain,
    success: selectTrain,
  }),
  Tool.make("get_punctuality", {
    description:
      "Historical Renfe network lateness statistics over 7, 30 or 90 completed days. Last month means 30d. Returns dates, thresholds and departure counts. Independent of live positions.",
    parameters: Schema.Struct({ window: period }),
    success: historyReport,
  }),
  Tool.make("get_delay_trend", {
    description:
      "Network delay counts over the last 2 to 60 feed minutes. Disclose missing minutes and recording status.",
    parameters: Schema.Struct({
      minutes: Schema.Int.check(Schema.isBetween({ minimum: 2, maximum: 60 })),
    }),
    success: trendReport,
  }),
  Tool.make("get_selected_notice", {
    description:
      "Retrieve the currently attached official Renfe notice by its verified ID. No matches means it is no longer actively reported.",
    success: noticeReport,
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
