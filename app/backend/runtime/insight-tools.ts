import { searchRailway } from "./railway-directory";
import { Effect, Option } from "effect";
import type { Toolkit } from "effect/ai";
import type { railwayTools } from "../operators/intelligence/effectful/railway-tools";
import { procedure } from "../operators/intelligence/pure/procedures";
import { published } from "../operators/intelligence/pure/notices";
import { recent } from "../../interfaces/fleet-history";
import { currentFleet } from "./fleet";
import { recording } from "./settings";
import { railwayData } from "./railway";
export const insightHandlers: Pick<
  Toolkit.HandlersFrom<typeof railwayTools.tools>,
  | "search_railway"
  | "get_notices"
  | "get_procedure"
  | "select_train"
  | "nearby_trains"
  | "rank_trains"
  | "get_punctuality"
  | "get_delay_trend"
> = {
  search_railway: searchRailway,
  select_train: (query) => Effect.succeed(query),
  rank_trains: (query) => Effect.succeed(query),
  nearby_trains: (query) => Effect.succeed(query),
  get_procedure: ({ topic }) => Effect.succeed(procedure(topic)),
  get_punctuality: ({ window }) => railwayData.chat.history(window),
  get_delay_trend: ({ minutes }) =>
    Effect.map(currentFleet.history, (h) => recent(h, minutes, recording !== undefined)),
  get_notices: ({ query }) =>
    recording !== undefined
      ? Effect.succeed({ status: "recording" as const })
      : Effect.map(railwayData.chat.alerts, ({ feed, now }) =>
          published(Option.getOrUndefined(feed), query, now),
        ),
};
