import { Effect, Schema } from "effect";
import { type Itinerary, Station, Stops } from "../../../../interfaces/itinerary.ts";
import type { Journey as LiveJourney, JourneyView } from "../../../../interfaces/journey.ts";
import { resolvePath } from "./railway-path.ts";
import { type Journey, JourneyCache, policies } from "./cache/service.ts";
import { RailwayError } from "./provider/service.ts";
import { RequestQueue } from "./queue/service.ts";
import { TrackNetwork } from "./track-network/service.ts";
import { TimetableStore } from "./timetable/service.ts";
import { resolveItinerary } from "./timetable.ts";

type TrainPosition = LiveJourney["live"];

const Route = Schema.Struct({
  trainId: Schema.NonEmptyString,
  stops: Schema.Array(
    Schema.Struct({
      ...Station,
      time: Schema.String,
      latitude: Schema.optionalKey(Schema.Unknown),
      longitude: Schema.optionalKey(Schema.Unknown),
    }),
  ),
  geometry: Schema.Array(
    Schema.Struct({
      latitude: Schema.Finite.check(Schema.isBetween({ minimum: -90, maximum: 90 })),
      longitude: Schema.Finite.check(Schema.isBetween({ minimum: -180, maximum: 180 })),
    }),
  ),
  geometrySource: Schema.optionalKey(Schema.String),
  railSections: Schema.optionalKey(Schema.Array(Schema.Tuple([Schema.Int, Schema.Int]))),
}).check(
  Schema.makeFilter(
    (route) =>
      route.railSections?.every(
        ([start, end]) => start >= 0 && end - start >= 2 && end <= route.geometry.length,
      ) ?? true,
    { expected: "connected sections within the route geometry" },
  ),
);

export type RailwayRoute = Journey<typeof Route.Type>;

type Lookups = {
  journey: (train: TrainPosition, view: JourneyView) => Effect.Effect<LiveJourney>;
  path: (train: TrainPosition) => ReturnType<typeof resolvePath>;
  itinerary: (train: TrainPosition) => Effect.Effect<Itinerary, RailwayError>;
  route: (id: string) => Effect.Effect<Journey<typeof Route.Type>, RailwayError>;
  stops: (id: string) => Effect.Effect<Journey<typeof Stops.Type>, RailwayError>;
};

export type RailwayData = { passenger: Lookups; chat: Lookups };

const decodeRoute = Schema.decodeUnknownEffect(Route);
const decodeStops = Schema.decodeUnknownEffect(Stops);

function invalid(): RailwayError {
  return new RailwayError({ reason: "invalid" });
}

function enrich(
  live: TrainPosition,
  view: JourneyView,
  lookups: Lookups,
): Effect.Effect<LiveJourney> {
  if (view === "path") {
    return lookups.path(live).pipe(
      Effect.orElseSucceed(() => null), // A route failure removes only the overlay.
      Effect.map((path) => ({ live, path })),
    );
  }
  return lookups.itinerary(live).pipe(
    Effect.orElseSucceed(() => null), // The live report survives a failed lookup.
    Effect.map((itinerary) => ({ live, itinerary })),
  );
}

export const railwayService = Effect.gen(function* () {
  const queue = yield* RequestQueue;
  const { create: makeJourneyCache } = yield* JourneyCache;
  const { load } = yield* TimetableStore;
  const tracks = yield* TrackNetwork;
  const route = makeJourneyCache<typeof Route.Type>(policies.route, () => true);
  const stops = makeJourneyCache<typeof Stops.Type>(
    policies.stops,
    (value) => value.detail !== null,
  );

  function forCaller(caller: "passenger" | "chat"): Lookups {
    const lookups: Lookups = {
      journey: (live, view) => enrich(live, view, lookups),
      path: (train) => resolvePath(train, load, tracks.load, lookups.route),
      itinerary: (train) => resolveItinerary(train, load, lookups.stops),
      route: (id) =>
        route(
          id,
          queue.lookup(caller, "route", id).pipe(
            Effect.flatMap(decodeRoute), // Validate the response before exposing the route.
            Effect.filterOrFail((route) => route.trainId === id, invalid),
            Effect.catchTag("SchemaError", () => Effect.fail(invalid())),
          ),
        ),
      stops: (id) =>
        stops(
          id,
          queue.lookup(caller, "stops", id).pipe(
            Effect.flatMap(decodeStops), // A null detail means there is no available itinerary.
            Effect.catchTag("SchemaError", () => Effect.fail(invalid())),
          ),
        ),
    };
    return lookups;
  }

  return { passenger: forCaller("passenger"), chat: forCaller("chat") };
});
