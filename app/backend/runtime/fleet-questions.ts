import { byNumber } from "../operators/intelligence/pure/number";
import { lineDelays } from "../operators/intelligence/pure/line";
import { distribution } from "../operators/intelligence/pure/distribution";
import { destinations } from "../operators/intelligence/pure/destinations";
import { Effect } from "effect";
import type { Toolkit } from "effect/ai";
import type { railwayTools } from "../operators/intelligence/effectful/railway-tools";
import { trainDelays } from "../operators/intelligence/pure/train-delays";
import { currentFleet } from "./fleet";
import type { ChatInput } from "@/app/interfaces/chat";

type Questions = Pick<
  Toolkit.HandlersFrom<typeof railwayTools.tools>,
  | "find_train"
  | "get_line_delays"
  | "get_delay_distribution"
  | "get_delayed_destinations"
  | "get_train_delays"
>;

export function fleetQuestions(selection: ChatInput["selection"], recorded: boolean): Questions {
  return {
    find_train: ({ trainCode }) =>
      Effect.map(currentFleet.current, (snapshot) => byNumber(snapshot, trainCode, recorded)),
    get_line_delays: () =>
      Effect.map(currentFleet.current, (snapshot) =>
        lineDelays(snapshot, selection?.kind === "line" ? selection.key : undefined, recorded),
      ),
    get_delay_distribution: () =>
      Effect.map(currentFleet.current, (snapshot) => distribution(snapshot, recorded)),
    get_delayed_destinations: () =>
      Effect.map(currentFleet.current, (snapshot) => destinations(snapshot, recorded)),
    get_train_delays: () =>
      Effect.map(currentFleet.current, (snapshot) => trainDelays(snapshot, recorded)),
  };
}
