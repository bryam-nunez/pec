import { Schema } from "effect";
export const mapView = Schema.Literals(["late", "on_time", "all"]);
export type MapView = typeof mapView.Type;
