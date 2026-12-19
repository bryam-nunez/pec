import type { FleetSnapshot } from "@/app/interfaces/fleet";
import type { TrainSelection } from "../train-selection";

type TrainPoints = GeoJSON.FeatureCollection<GeoJSON.Point, { id: string; selected?: number }>;

export function trainPoints(fleet: FleetSnapshot | null, selection?: TrainSelection): TrainPoints {
  const trains = fleet?.trains ?? [];
  const highlighted = selection?.activeId ? new Set([selection.activeId]) : selection?.ids;
  return {
    type: "FeatureCollection",
    features: trains.map(({ id, longitude, latitude }) => ({
      type: "Feature",
      properties: highlighted?.has(id) ? { id, selected: 1 } : { id },
      geometry: { type: "Point", coordinates: [longitude, latitude] },
    })),
  };
}
