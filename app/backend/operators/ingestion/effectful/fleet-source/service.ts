import { Context, Data, type Stream } from "effect";
import type { FleetSnapshot } from "@/app/interfaces/fleet";

export type FleetReport = FleetSnapshot | "unavailable";

export class FleetSourceError extends Data.TaggedError("FleetSourceError")<{
  message: string;
  cause: unknown;
}> {}

export class FleetSource extends Context.Service<
  FleetSource,
  {
    readonly reports: Stream.Stream<FleetReport, Error>;
  }
>()("pec/ingestion/FleetSource") {}
