import { Effect, Layer } from "effect";
import { makeJourneyCache } from "../operators/railway/effectful/cache/implementations/memory.ts";
import { JourneyCache } from "../operators/railway/effectful/cache/service.ts";
import { RailwayProvider, type Lookup } from "../operators/railway/effectful/provider/service.ts";
import { memoryQueue } from "../operators/railway/effectful/queue/implementations/memory.ts";
import { RequestQueue } from "../operators/railway/effectful/queue/service.ts";
import { railwayService, type RailwayData } from "../operators/railway/effectful/railway-data.ts";
import {
  TimetableStore,
  type LoadTimetable,
} from "../operators/railway/effectful/timetable/service.ts";
import { timetableLayer, trackLayer } from "./railway-files.ts";

// Assemble once per application, or once per isolated test. Both caller priorities share these resources.
export function makeRailwayData(request: Lookup, load?: LoadTimetable): RailwayData {
  const provider = Layer.succeed(RailwayProvider, { request });
  const queue = Layer.effect(RequestQueue, memoryQueue).pipe(Layer.provide(provider));
  const services = Layer.mergeAll(
    queue,
    Layer.succeed(JourneyCache, { create: makeJourneyCache }),
    load ? Layer.succeed(TimetableStore, { load }) : timetableLayer,
    trackLayer,
  );
  return Effect.runSync(Effect.provide(railwayService, services));
}
