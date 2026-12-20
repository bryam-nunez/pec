import { Schema } from "effect";
import { Tool } from "effect/ai";
import { mapView } from "@/app/interfaces/chat-map";
import { alertReport } from "../pure/delay-alerts";
import { references } from "../pure/guide";

export const passengerTools = [
  Tool.make("set_map_view", {
    description:
      "Only when explicitly asked to change the map. Replace filters with late (positive delay), on_time (on time or early, excluding unknown), or all (clear filters only when requested). Applies on successful reply.",
    parameters: Schema.Struct({ view: mapView }),
    success: mapView,
  }),
  Tool.make("get_delay_alerts", {
    description:
      "Find possible disruptions where at least two trains report over 15 minutes late at the same next stop. These are signals, never confirmed incidents.",
    success: alertReport,
  }),
  Tool.make("search_guide", {
    description:
      "Look up PEC documentation on timetables, train stops, station boards, routes or cached data. Use specific English keywords. No official operating protocols.",
    parameters: Schema.Struct({ query: Schema.NonEmptyString.check(Schema.isMaxLength(200)) }),
    success: references,
  }),
] as const;
