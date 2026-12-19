import { Effect, Schema } from "effect";
import { type Journey, makeJourneyCache, policies } from "./railway-cache.ts";
import { type Lookup, openFleetStream, RailwayError, requestRailway } from "./railway-provider.ts";
import { RailwayQueue } from "./railway-queue.ts";

const Station = {
  stationCode: Schema.NonEmptyString,
  stationName: Schema.optionalKey(Schema.Trim),
};

const Route = Schema.Struct({
  trainId: Schema.NonEmptyString,
  stops: Schema.Array(Schema.Struct({ ...Station, time: Schema.String })),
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

const Stops = Schema.Struct({
  detail: Schema.NullOr(
    Schema.Struct({
      trainCode: Schema.NonEmptyString,
      originCode: Schema.NonEmptyString,
      destinationCode: Schema.NonEmptyString,
      stops: Schema.Array(
        Schema.Struct({
          ...Station,
          arrivalTime: Schema.optionalKey(Schema.Int),
          departureTime: Schema.optionalKey(Schema.Int),
        }),
      ),
    }),
  ),
});

type Lookups = {
  route: (id: string) => Effect.Effect<Journey<typeof Route.Type>, RailwayError>;
  stops: (id: string) => Effect.Effect<Journey<typeof Stops.Type>, RailwayError>;
};

type RailwayData = { passenger: Lookups; chat: Lookups };

const decodeRoute = Schema.decodeUnknownEffect(Route);
const decodeStops = Schema.decodeUnknownEffect(Stops);

function invalid(): RailwayError {
  return new RailwayError({ reason: "invalid" });
}

export function makeRailwayData(lookup: Lookup): RailwayData {
  const queue = new RailwayQueue(lookup);
  const route = makeJourneyCache<typeof Route.Type>(policies.route, () => true);
  const stops = makeJourneyCache<typeof Stops.Type>(
    policies.stops,
    (value) => value.detail !== null,
  );

  function forCaller(caller: "passenger" | "chat"): Lookups {
    return {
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
  }

  return { passenger: forCaller("passenger"), chat: forCaller("chat") };
}

// Server consumers share this instance. A new queue per caller would multiply the budget.
export const railwayData = { ...makeRailwayData(requestRailway), openFleetStream };
