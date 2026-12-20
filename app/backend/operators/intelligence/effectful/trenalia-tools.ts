import { Schema } from "effect";
import { Tool } from "effect/ai";
import { matches, trenaliaCall, trenaliaReport } from "../../../../interfaces/trenalia";

export const trenaliaTools = [
  Tool.make("discover_trenalia", {
    description:
      "Find up to four approved Trenalia MCP capabilities by English keywords. For collision alerts, weather risks, incident impact, predicted disruption, reliability, monthly reports, station boards or transfers. Follow with call_trenalia. ? means optional.",
    parameters: Schema.Struct({ query: Schema.NonEmptyString.check(Schema.isMaxLength(120)) }),
    success: matches,
  }),
  Tool.make("call_trenalia", {
    description:
      "Execute one discovered tool. Use parameters: [] for none. Otherwise supply only listed fields as pairs like [{field:'days',value:'7'}]. Use digits for train, station or destination (to) codes and series. Month YYYY-MM, days 7/30/90, horizon 15–720 minutes. No extra fields.",
    parameters: trenaliaCall,
    success: trenaliaReport,
  }),
] as const;
