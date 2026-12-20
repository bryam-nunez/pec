import { Effect, Layer } from "effect";
import type { CheckResult, ModelOptions } from "@/app/interfaces/model";
import { checkModel } from "../pipelines/check-model";
import { ModelSettings } from "../operators/intelligence/effectful/settings/service";
import { environment } from "../operators/intelligence/effectful/settings/implementations/environment";
import { ModelProvider } from "../operators/intelligence/effectful/provider/service";
import { anthropic } from "../operators/intelligence/effectful/provider/implementations/anthropic";
import { openai } from "../operators/intelligence/effectful/provider/implementations/openai";

export const settings = Layer.effect(ModelSettings, environment);
const services = Layer.merge(settings, Layer.succeed(ModelProvider, { openai, anthropic }));

export function modelOptions(): ModelOptions {
  return Effect.runSync(Effect.provide(ModelSettings, settings)).options;
}

export function verifyModel(input: unknown, signal: AbortSignal): Promise<CheckResult> {
  return Effect.runPromise(Effect.provide(checkModel(input), services), { signal });
}
