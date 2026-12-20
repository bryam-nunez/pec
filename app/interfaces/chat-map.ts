import { Schema } from "effect";
export const mapView = Schema.Literals(["late", "all"]);
export type MapView = typeof mapView.Type;
