import { Context, type Effect } from "effect";
import type { Endpoint, RailwayError } from "../provider/service.ts";

export type Caller = "passenger" | "chat";

export class RequestQueue extends Context.Service<
  RequestQueue,
  {
    readonly now: Effect.Effect<number>;
    readonly lookup: (
      caller: Caller,
      endpoint: Endpoint,
      id: string,
    ) => Effect.Effect<unknown, RailwayError>;
  }
>()("pec/railway/RequestQueue") {}
