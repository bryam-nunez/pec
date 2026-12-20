import { Effect, Schema, Stream, SubscriptionRef } from "effect";
import { FleetSnapshot } from "../../../../../../interfaces/fleet";

import type { CurrentFleet, Report } from "../service";

import { accumulate, type Minute } from "../../../../../../interfaces/fleet-history";
type State = { report: Report; history: readonly Minute[] };
const decodeFleetSnapshot = Schema.decodeUnknownEffect(FleetSnapshot);

export const makeCurrentFleet = Effect.map(
  SubscriptionRef.make<State>({ report: null, history: [] }),
  bindFleet,
);

function bindFleet(state: SubscriptionRef.SubscriptionRef<State>): CurrentFleet {
  function updateFleet(snapshot: FleetSnapshot): Effect.Effect<void> {
    return SubscriptionRef.update(state, (old) => ({
      report: snapshot,
      history: accumulate(old.history, snapshot),
    }));
  }

  function publish(input: unknown): Effect.Effect<void, Schema.SchemaError> {
    const publication = Effect.succeed(input).pipe(
      Effect.flatMap(decodeFleetSnapshot), // Run the decoder and pass its result forward on success.
      Effect.flatMap(updateFleet), // Run the update only if decoding succeeded and return its result.
    );
    return publication;
  }

  return {
    history: Effect.map(SubscriptionRef.get(state), (s) => s.history),
    current: Effect.map(SubscriptionRef.get(state), ({ report }) =>
      report === "unavailable" ? null : report,
    ),
    disconnect: SubscriptionRef.set(state, { report: "unavailable", history: [] }),
    changes: Stream.map(SubscriptionRef.changes(state), (s) => s.report),
    publish,
  };
}
