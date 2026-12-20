import { band } from "../network";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import type { TrainSelection } from "../train-selection";

type TrainPoints = GeoJSON.FeatureCollection<
  GeoJSON.Point,
  { id: string; band: number; selected?: number }
>;

export function trainPoints(fleet: FleetSnapshot | null, selection?: TrainSelection): TrainPoints {
  const trains = fleet?.trains ?? [];
  return {
    type: "FeatureCollection",
    features: trains.map(({ id, delayMinutes, longitude, latitude }) => ({
      type: "Feature",
      properties: { id, band: band(delayMinutes), ...(selection === id ? { selected: 1 } : {}) },
      geometry: { type: "Point", coordinates: [longitude, latitude] },
    })),
  };
}
