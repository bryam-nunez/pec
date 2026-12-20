import { Effect } from "effect";
import { expect, test } from "vite-plus/test";
import { makeCurrentFleet } from "../operators/ingestion/effectful/current-fleet/implementations/memory";
import { JourneyReader } from "../operators/railway/effectful/journey-reader";
import { readJourney } from "./read-journey";

const path = {
  source: "timetable",
  partial: false,
  sections: [
    [
      [1, 41],
      [2, 42],
    ],
  ],
} as const;
const updatedAt = "2026-12-19T14:40:48Z";
const train = {
  id: "c-live",
  trainCode: "27644",
  observedAt: updatedAt,
  fixSource: "gps",
  delayMinutes: 7,
  latitude: 40,
  longitude: -3,
};

test.each([
  { name: "train departed", trains: [], expected: undefined },
  {
    name: "same journey, new delay",
    trains: [{ ...train, delayMinutes: 9 }],
    expected: { live: { ...train, delayMinutes: 9 }, path },
  },
  {
    name: "different destination",
    trains: [{ ...train, destinationCode: "70200" }],
    expected: { live: { ...train, destinationCode: "70200" }, path: null },
  },
])("recheck a queued path when $name", async ({ trains, expected }) => {
  const fleet = Effect.runSync(makeCurrentFleet);
  Effect.runSync(fleet.publish({ updatedAt, trains: [train] }));
  const result = readJourney({ id: train.id, view: "path" }).pipe(
    Effect.provideService(JourneyReader, {
      current: fleet.current,
      journey: (live) =>
        fleet.publish({ updatedAt, trains }).pipe(Effect.orDie, Effect.as({ live, path })),
    }),
  );
  expect(await Effect.runPromise(result)).toEqual(expected);
});
