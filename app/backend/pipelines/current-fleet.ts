import { Effect, Schema, type Stream, SubscriptionRef } from "effect";
import { FleetSnapshot } from "../../interfaces/fleet";

const decodeFleetSnapshot = Schema.decodeUnknownEffect(FleetSnapshot);

type CurrentFleet = {
  current: Effect.Effect<FleetSnapshot | null>;
  changes: Stream.Stream<FleetSnapshot | null>;
  publish: (input: unknown) => Effect.Effect<void, Schema.SchemaError>;
};

export function makeCurrentFleet(): CurrentFleet {
  const state = Effect.runSync(SubscriptionRef.make<FleetSnapshot | null>(null));

  function updateFleet(snapshot: FleetSnapshot): Effect.Effect<void> {
    return SubscriptionRef.set(state, snapshot);
  }

  function publish(input: unknown): Effect.Effect<void, Schema.SchemaError> {
    const publication = Effect.succeed(input).pipe(
      Effect.flatMap(decodeFleetSnapshot), // Run the decoder and pass its result forward on success.
      Effect.flatMap(updateFleet), // Run the update only if decoding succeeded and return its result.
    );
    return publication;
  }

  return {
    current: SubscriptionRef.get(state),
    changes: SubscriptionRef.changes(state),
    publish,
  };
}

// Share the latest snapshot across requests in this server process.
const shared = globalThis as typeof globalThis & { pecFleet?: CurrentFleet };
export const currentFleet = (shared.pecFleet ??= makeCurrentFleet());
