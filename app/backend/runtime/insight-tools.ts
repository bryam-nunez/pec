import { searchRailway } from "./railway-directory";
import { Effect } from "effect";
import type { Toolkit } from "effect/ai";
import type { railwayTools } from "../operators/intelligence/effectful/railway-tools";
import { procedure } from "../operators/intelligence/pure/procedures";
import { officialNotices, analyzeNotices } from "./notices";
import { recent } from "../../interfaces/fleet-history";
import { currentFleet } from "./fleet";
import { recording } from "./settings";
import { railwayData } from "./railway";
export const insightHandlers: Pick<
  Toolkit.HandlersFrom<typeof railwayTools.tools>,
  | "search_railway"
  | "get_notices"
  | "analyze_notices"
  | "get_procedure"
  | "select_train"
  | "nearby_trains"
  | "rank_trains"
  | "get_punctuality"
  | "get_delay_trend"
> = {
  search_railway: searchRailway,
  analyze_notices: analyzeNotices,
  select_train: (query) => Effect.succeed(query),
  rank_trains: (query) => Effect.succeed(query),
  nearby_trains: (query) => Effect.succeed(query),
  get_procedure: ({ topic }) => Effect.succeed(procedure(topic)),
  get_punctuality: ({ window }) => railwayData.chat.history(window),
  get_delay_trend: ({ minutes }) =>
    Effect.map(currentFleet.history, (h) => recent(h, minutes, recording !== undefined)),
  get_notices: ({ query }) => officialNotices(query),
};
export function selectedNotice(
  id: string | undefined,
): Pick<Toolkit.HandlersFrom<typeof railwayTools.tools>, "get_selected_notice"> {
  return {
    get_selected_notice: () =>
      id ? officialNotices("", { id }) : Effect.succeed({ status: "unavailable" as const }),
  };
}
