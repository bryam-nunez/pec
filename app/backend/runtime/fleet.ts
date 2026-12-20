import { Context, Effect, Stream } from "effect";
import type { FleetSnapshot } from "../../interfaces/fleet";
import type { CurrentFleet } from "../operators/ingestion/effectful/current-fleet/service";
import { makeCurrentFleet } from "../operators/ingestion/effectful/current-fleet/implementations/memory";

// Share the latest snapshot across requests and development module reloads.
const shared = globalThis as typeof globalThis & { pecFleet?: CurrentFleet };
export const currentFleet = (shared.pecFleet ??= Effect.runSync(makeCurrentFleet));

export function readFleet(): FleetSnapshot | null {
  return Effect.runSync(currentFleet.current);
}

export function fleetEvents(signal: AbortSignal): ReadableStream<Uint8Array> {
  const events = currentFleet.changes.pipe(
    Stream.map((snapshot) => `data: ${JSON.stringify(snapshot)}\n\n`),
    Stream.encodeText,
  );
  return Stream.toReadableStreamWith(events, Context.empty(), { signal });
}
