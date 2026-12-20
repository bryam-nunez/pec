import { LngLat, type TransformConstrainFunction } from "maplibre-gl";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { stationZoom } from "./train-picker";

type Camera = {
  getZoom: () => number;
  getContainer: () => Pick<HTMLElement, "clientWidth" | "clientHeight">;
  transform: { applyConstrain: TransformConstrainFunction };
  easeTo: (options: { center: LngLat; zoom: number; offset: [number, number] }) => void;
};

export function centerTrain(
  map: Camera,
  train: Pick<TrainPosition, "longitude" | "latitude">,
  card: Pick<HTMLElement, "offsetWidth" | "offsetLeft" | "offsetTop">,
  minimum = 0,
): void {
  const center = new LngLat(train.longitude, train.latitude);
  // The mainland overview locks panning. Check the same bounds as the map.
  let zoom = Math.max(minimum, map.getZoom());
  while (zoom < stationZoom) {
    const allowed = map.transform.applyConstrain(center, zoom).center;
    if (allowed.lng === center.lng && allowed.lat === center.lat) break;
    zoom = Math.min(zoom + 0.25, stationZoom);
  }
  // Move halfway across the space covered by the left card or up from the bottom card.
  const { clientWidth, clientHeight } = map.getContainer();
  const offset: [number, number] =
    card.offsetWidth <= clientWidth / 2
      ? [(card.offsetLeft + card.offsetWidth) / 2, 0]
      : [0, (card.offsetTop - clientHeight) / 2];
  map.easeTo({ center, zoom, offset });
}
