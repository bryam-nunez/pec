import { readFile } from "node:fs/promises";
import { Schema } from "effect";
import { Coordinate } from "../../../../../../interfaces/rail-path.ts";
import { type RailwayGraph, railwayGraph } from "../../../pure/railway-graph.ts";
import type { MapLayer } from "../service.ts";
const decode = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      type: Schema.Literal("MultiLineString"),
      coordinates: Schema.Array(Schema.Array(Coordinate)),
    }),
  ),
);
const files = {
  overview: "maps/railways.geojson",
  detail: "maps/railways-detail.geojson",
  narrow: "maps/railways-narrow.geojson",
  fine: "maps/railways-fine.geojson",
};

const graphs: Partial<Record<MapLayer, Promise<RailwayGraph | undefined>>> = {};

export function loadGraph(layer: MapLayer): Promise<RailwayGraph | undefined> {
  const file = files[layer];
  graphs[layer] ??= readFile(file, "utf8")
    .then(decode)
    .then((map) => railwayGraph(map.coordinates, layer === "overview" ? "overview" : "detail"))
    .catch(() => undefined);
  return graphs[layer];
}
