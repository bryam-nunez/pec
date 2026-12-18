import { Effect, Schema, SubscriptionRef } from "effect";
import { FleetSnapshot } from "../../interfaces/fleet";

const decode = Schema.decodeUnknownEffect(FleetSnapshot);

export function makeCurrentFleet() {
  const state = Effect.runSync(SubscriptionRef.make<FleetSnapshot | null>(null));
  return {
    current: SubscriptionRef.get(state),
    changes: SubscriptionRef.changes(state),
    publish: (input: unknown) =>
      decode(input).pipe(Effect.flatMap((snapshot) => SubscriptionRef.set(state, snapshot))),
  };
}

// Share the latest snapshot across requests in this server process.
export const currentFleet = makeCurrentFleet();
