import { Effect } from "effect";
import type { TrainPosition } from "../../interfaces/fleet";
import { journeyKey, type Journey, type JourneyView } from "../../interfaces/journey";
import { JourneyReader } from "../operators/railway/effectful/journey-reader";

type Query = { id: string; view: JourneyView };

function currentTrain(id: string): Effect.Effect<TrainPosition | undefined, never, JourneyReader> {
  return Effect.flatMap(JourneyReader, ({ current }) =>
    Effect.map(current, (fleet) => fleet?.trains.find((train) => train.id === id)),
  );
}

function enrich(query: Query): Effect.Effect<Journey | undefined, never, JourneyReader> {
  return Effect.flatMap(currentTrain(query.id), (train) => {
    if (!train) return Effect.undefined;
    return Effect.flatMap(JourneyReader, (reader) => reader.journey(train, query.view));
  });
}

// The queue may have waited through several fleet updates. Only keep matching evidence.
function refresh(
  result: Journey | undefined,
): Effect.Effect<Journey | undefined, never, JourneyReader> {
  if (!result) return Effect.undefined;
  return Effect.map(currentTrain(result.live.id), (live) => {
    if (!live) return undefined;
    if (journeyKey(live) === journeyKey(result.live)) return { ...result, live };
    return "path" in result ? { live, path: null } : { live, itinerary: null };
  });
}

export function readJourney(
  query: Query,
): Effect.Effect<Journey | undefined, never, JourneyReader> {
  const journey = Effect.succeed(query).pipe(
    Effect.flatMap(enrich), // Run the lookup for a live train and pass its result forward.
    Effect.flatMap(refresh), // Read the latest fleet and replace stale evidence before returning.
  );
  return journey;
}
