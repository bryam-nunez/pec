import { Effect, Stream } from "effect";
import type {
  CurrentFleet,
  FleetStore,
} from "../operators/ingestion/effectful/current-fleet/service";
import { FleetSource } from "../operators/ingestion/effectful/fleet-source/service";

function followSource(fleet: CurrentFleet): Effect.Effect<void, Error, FleetSource> {
  return Effect.flatMap(FleetSource, ({ reports }) =>
    Stream.runForEach(reports, (report) =>
      report === "unavailable" ? fleet.disconnect : fleet.publish(report),
    ),
  );
}

export function ingestFleet(
  fleet: Effect.Effect<CurrentFleet, never, FleetStore>,
): Effect.Effect<void, Error, FleetSource | FleetStore> {
  const ingestion = fleet.pipe(
    Effect.flatMap(followSource), // Run the supplied stream and stop if a publication fails.
  );
  return ingestion;
}
