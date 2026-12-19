import type { FleetSnapshot } from "@/app/interfaces/fleet";

type TrainPoints = GeoJSON.FeatureCollection<GeoJSON.Point, { id: string }>;

export function trainPoints(fleet: FleetSnapshot | null): TrainPoints {
  const trains = fleet?.trains ?? [];
  return {
    type: "FeatureCollection",
    features: trains.map(({ id, longitude, latitude }) => ({
      type: "Feature",
      properties: { id },
      geometry: { type: "Point", coordinates: [longitude, latitude] },
    })),
  };
}
