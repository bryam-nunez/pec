import { Context, type Effect } from "effect";
import type { FleetSnapshot, TrainPosition } from "../../../../interfaces/fleet";
import type { Journey, JourneyView } from "../../../../interfaces/journey";

export class JourneyReader extends Context.Service<
  JourneyReader,
  {
    readonly current: Effect.Effect<FleetSnapshot | null>;
    readonly journey: (train: TrainPosition, view: JourneyView) => Effect.Effect<Journey>;
  }
>()("pec/railway/JourneyReader") {}
