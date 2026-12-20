import { Context, type Effect } from "effect";
import type { CheckResult, Connection } from "@/app/interfaces/model";

export type Probe = (connection: Connection) => Effect.Effect<CheckResult>;
export class ModelProvider extends Context.Service<
  ModelProvider,
  {
    openai: Probe;
    anthropic: Probe;
  }
>()("pec/intelligence/ModelProvider") {}
