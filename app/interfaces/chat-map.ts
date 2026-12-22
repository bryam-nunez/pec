import { Schema } from "effect";
export const quickView = Schema.Literals([
  "late",
  "on_time",
  "1_5",
  "6_15",
  "16_30",
  "over_30",
  "unknown",
  "all",
  "reset",
]);
export type QuickView = typeof quickView.Type;
const item = Schema.Struct({
  field: Schema.Literals([
    "Service",
    "Line",
    "Delay",
    "Origin",
    "Destination",
    "Station",
    "OpenStation",
    "Show",
    "Hide",
  ]),
  value: Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(180)),
});
export const configureMap = Schema.Struct({
  mode: Schema.Literals(["replace", "refine", "add", "remove"]),
  items: Schema.NonEmptyArray(item).check(Schema.isMaxLength(24)),
});
export type MapChange = typeof configureMap.Type;
export const inspectMap = Schema.Struct({
  inspect: Schema.Literals([
    "Active",
    "Line",
    "Service",
    "Origin",
    "Destination",
    "Delay",
    "Station",
    "Layers",
  ]),
});
export type MapQuery = typeof inspectMap.Type;
export const selectTrain = Schema.Struct({
  trainCode: Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(40)),
});
export const nearbyTrains = Schema.Struct({
  lateOnly: Schema.optional(Schema.Boolean),
  place: Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(120)),
  radiusKm: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 100 })),
});
export const rankTrains = Schema.Struct({
  place: nearbyTrains.fields.place,
  order: Schema.Literals(["nearest", "furthest"]),
  count: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 10 })),
});
export const mapView = Schema.Union([
  quickView,
  configureMap,
  inspectMap,
  selectTrain,
  nearbyTrains,
  rankTrains,
]);
export type MapView = typeof mapView.Type;
// Local display metadata stays out of the model's tool schemas and history.
export type LocalList = {
  heading: string;
  items: {
    text: string;
    view: Extract<MapView, { place: string } | { trainCode: string }>;
    id?: string;
    detail?: string;
  }[];
};
export type LocalAction = { id?: string; list?: (list: LocalList) => void };
export type ApplyView = (view: MapView, local?: LocalAction) => string | void;
