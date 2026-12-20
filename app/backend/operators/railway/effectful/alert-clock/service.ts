import { Context, type Effect } from "effect";
export class AlertClock extends Context.Service<
  AlertClock,
  {
    readonly now: Effect.Effect<number>;
    readonly wait: (milliseconds: number) => Effect.Effect<void>;
  }
>()("pec/railway/AlertClock") {}
