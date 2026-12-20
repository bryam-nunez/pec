import { delayReport } from "../pure/train-delays";
import { Schema } from "effect";
import { Tool } from "effect/ai";
import { quickView, configureMap, inspectMap } from "@/app/interfaces/chat-map";
import { alertReport } from "../pure/delay-alerts";
import { references } from "../pure/guide";

const delays = Tool.make("get_train_delays", {
  description:
    "Read the latest network-wide fleet snapshot for current delays. Returns the reported late count and up to ten most delayed trains. No map filters or historical data.",
  success: delayReport,
});
export const passengerTools = [
  delays,
  Tool.make("set_map_view", {
    description:
      "Only when explicitly asked to change the map. Replace filters. Use 1_5 for one to five minutes late, 6_15 for six to fifteen, 16_30 for sixteen to thirty, over_30 above thirty, unknown for missing delays, on_time for on time or early, late for all positive delays, all to clear filters or reset to also restore layers. Applies on successful reply.",
    parameters: Schema.Struct({ view: quickView }),
    success: quickView,
  }),
  Tool.make("inspect_map", {
    description:
      "Display available filter choices or current filters and hidden layers in the sending browser. No changes. The browser supplies the result.",
    parameters: inspectMap,
    success: inspectMap,
  }),
  Tool.make("configure_map", {
    description:
      "Apply one batch in this tab. Each item has field and value. Line, Service, Origin, Destination use exact labels. Station filters trains stopping there. OpenStation opens a card by name or code. Delay values: on_time, 1_5, 6_15, 16_30, over_30, unknown, late. Show or Hide values: Trains, Stations, Railway lines, Station names. Mode replace starts fresh, refine replaces only specified fields, add includes alternatives, remove deselects listed values. Visibility and opening cards preserve filters.",
    parameters: configureMap,
    success: configureMap,
  }),
  Tool.make("get_delay_alerts", {
    description:
      "Find possible disruptions where at least two trains report over 15 minutes late at the same next stop. These are signals, never confirmed incidents.",
    success: alertReport,
  }),
  Tool.make("search_guide", {
    description:
      "Look up PEC documentation on how PEC maps are implemented, MapLibre, clustering, live updates, timetables, train stops, station boards, routes or cached data. Use specific English keywords. No official operating protocols.",
    parameters: Schema.Struct({ query: Schema.NonEmptyString.check(Schema.isMaxLength(200)) }),
    success: references,
  }),
] as const;
