import { Context, type Effect } from "effect";
import type { CheckResult, Connection } from "@/app/interfaces/model";

export type ResolvedConnection = Connection & { publicOnly?: boolean };
export type Probe = (connection: ResolvedConnection) => Effect.Effect<CheckResult>;
export class ModelProvider extends Context.Service<
  ModelProvider,
  {
    openai: Probe;
    anthropic: Probe;
  }
>()("pec/intelligence/ModelProvider") {}
