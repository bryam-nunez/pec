import { Clock, Data, DateTime, Effect, Schema, Stream } from "effect";
import { FleetSnapshot } from "../../../../../../interfaces/fleet.ts";

class ReplayError extends Data.TaggedError("ReplayError")<{ readonly message: string }> {}

const decode = Schema.decodeUnknownEffect(
  Schema.NonEmptyArray(Schema.fromJsonString(FleetSnapshot)),
);

function publishedAt(snapshot: FleetSnapshot): number {
  // The shared schema has already checked the UTC timestamp.
  return DateTime.toEpochMillis(DateTime.makeUnsafe(snapshot.updatedAt));
}

export function replayFleet(
  recording: string,
  speed = 1,
): Stream.Stream<FleetSnapshot, Schema.SchemaError | ReplayError> {
  return Stream.unwrap(
    Effect.gen(function* () {
      if (!Number.isFinite(speed) || speed <= 0) {
        return yield* new ReplayError({ message: "Replay speed must be positive and finite" });
      }
      const snapshots = yield* decode(recording.trimEnd().split(/\r?\n/));
      const first = publishedAt(snapshots[0]);
      let previous = first;
      for (const snapshot of snapshots) {
        const time = publishedAt(snapshot);
        if (time < previous) {
          return yield* new ReplayError({ message: "Fleet updates are out of order" });
        }
        previous = time;
      }

      // Anchor every deadline to the start so processing time does not accumulate.
      const start = yield* Clock.currentTimeMillis;
      return Stream.fromIterable(snapshots).pipe(
        Stream.mapEffect((snapshot) =>
          Effect.gen(function* () {
            const offset = (publishedAt(snapshot) - first) / speed;
            const elapsed = (yield* Clock.currentTimeMillis) - start;
            if (offset > elapsed) yield* Effect.sleep(offset - elapsed);
            return snapshot;
          }),
        ),
      );
    }),
  );
}
