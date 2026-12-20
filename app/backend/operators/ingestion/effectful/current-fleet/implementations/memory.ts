import { Effect, Schema, SubscriptionRef } from "effect";
import { FleetSnapshot } from "../../../../../../interfaces/fleet";

import type { CurrentFleet, Report } from "../service";

const decodeFleetSnapshot = Schema.decodeUnknownEffect(FleetSnapshot);

export const makeCurrentFleet = Effect.map(SubscriptionRef.make<Report>(null), bindFleet);

function bindFleet(state: SubscriptionRef.SubscriptionRef<Report>): CurrentFleet {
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
    current: Effect.map(SubscriptionRef.get(state), (report) =>
      report === "unavailable" ? null : report,
    ),
    disconnect: SubscriptionRef.set(state, "unavailable"),
    changes: SubscriptionRef.changes(state),
    publish,
  };
}
