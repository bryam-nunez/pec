import { Context } from "effect";
import type { RailwayGraph } from "../../pure/railway-graph.ts";

export type MapLayer = "overview" | "detail" | "narrow" | "fine";
export type LoadGraph = (layer: MapLayer) => Promise<RailwayGraph | undefined>;

export class TrackNetwork extends Context.Service<TrackNetwork, { readonly load: LoadGraph }>()(
  "pec/railway/TrackNetwork",
) {}
