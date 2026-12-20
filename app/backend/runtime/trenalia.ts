import { Effect } from "effect";
import type { Toolkit } from "effect/ai";
import type { railwayTools } from "../operators/intelligence/effectful/railway-tools";
import { discover, parseCall } from "../operators/railway/pure/trenalia";
import { railwayData } from "./railway";
import { recording } from "./settings";
import type { TrenaliaReport, trenaliaCall } from "../../interfaces/trenalia";

type Handlers = Pick<
  Toolkit.HandlersFrom<typeof railwayTools.tools>,
  "discover_trenalia" | "call_trenalia"
>;
export function trenaliaHandlers(): Handlers {
  // One handler set per answer. A different tab or later turn must discover again.
  const approved = new Set<string>();
  function call(request: typeof trenaliaCall.Type): Effect.Effect<TrenaliaReport> {
    if (recording !== undefined) return Effect.succeed({ status: "recording" });
    const input = parseCall(request);
    if (!input) return Effect.succeed({ status: "invalid-parameters" });
    if (!approved.has(input.tool)) return Effect.succeed({ status: "discover-first" });
    return railwayData.chat.trenalia(input);
  }
  return {
    discover_trenalia: ({ query }) =>
      Effect.sync(() => {
        const results = discover(query);
        for (const result of results) approved.add(result.tool);
        return results;
      }),
    call_trenalia: call,
  };
}
