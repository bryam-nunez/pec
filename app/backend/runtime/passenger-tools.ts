import { selectedNotice, insightHandlers } from "./insight-tools";
import { fleetQuestions } from "./fleet-questions";
import type { ChatInput } from "@/app/interfaces/chat";
import { Effect } from "effect";
import type { Toolkit } from "effect/ai";
import type { railwayTools } from "../operators/intelligence/effectful/railway-tools";
import { searchGuide } from "../operators/intelligence/pure/guide";
import { delayAlerts } from "../operators/intelligence/pure/delay-alerts";
import { currentFleet } from "./fleet";
import { recording } from "./settings";
const extras: Pick<
  Toolkit.HandlersFrom<typeof railwayTools.tools>,
  "set_map_view" | "inspect_map" | "configure_map" | "get_delay_alerts" | "search_guide"
> = {
  inspect_map: (query) => Effect.succeed(query),
  configure_map: (change) => Effect.succeed(change),
  set_map_view: ({ view }) => Effect.succeed(view),
  get_delay_alerts: () =>
    Effect.map(currentFleet.current, (snapshot) => delayAlerts(snapshot, recording !== undefined)),
  search_guide: ({ query }) => Effect.succeed(searchGuide(query)),
};

export function passengerHandlers(
  selection: ChatInput["selection"],
): ReturnType<typeof selectedNotice> &
  typeof extras &
  typeof insightHandlers &
  ReturnType<typeof fleetQuestions> {
  return {
    ...selectedNotice(selection?.kind === "notice" ? selection.key : undefined),
    ...extras,
    ...insightHandlers,
    ...fleetQuestions(selection, recording !== undefined),
  };
}
