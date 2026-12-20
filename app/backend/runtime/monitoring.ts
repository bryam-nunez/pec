import { Effect, Layer } from "effect";
import type { Endpoint } from "@/app/interfaces/monitoring";
import { makeMonitor } from "../operators/monitoring/effectful/metrics/implementations/memory";
import { Metrics, type Monitor } from "../operators/monitoring/effectful/metrics/service";

const host = globalThis as typeof globalThis & { pecMetrics?: Monitor };
const layer = Layer.succeed(Metrics, (host.pecMetrics ??= makeMonitor()));
export const metrics = Effect.runSync(Effect.provide(Metrics, layer));

export function measured(name: Endpoint, respond: () => Response): Response {
  const finish = metrics.request(name);
  let status = 500;
  try {
    const response = respond();
    status = response.status;
    return response;
  } finally {
    finish(status);
  }
}
export async function timed(name: Endpoint, respond: () => Promise<Response>): Promise<Response> {
  const finish = metrics.request(name);
  let status = 500;
  try {
    const response = await respond();
    status = response.status;
    return response;
  } finally {
    finish(status);
  }
}
