import { LngLat } from "maplibre-gl";
import { expect, test, vi } from "vite-plus/test";
import { centerTrain } from "./train-camera";

const train = { longitude: -3.6896, latitude: 40.4065 };
const center = new LngLat(train.longitude, train.latitude);
const easeTo = vi.fn<(options: { center: LngLat; zoom: number }) => void>();

test("center a repeated selection without resetting the passenger's zoom", () => {
  const map = {
    easeTo,
    getZoom: (): number => 15,
    transform: {
      applyConstrain: (point: LngLat, zoom: number): { center: LngLat; zoom: number } => ({
        center: point,
        zoom,
      }),
    },
  };
  centerTrain(map, train);
  centerTrain(map, train);
  expect(easeTo).toHaveBeenCalledTimes(2);
  expect(easeTo).toHaveBeenLastCalledWith({ center, zoom: 15 });
});

test("zoom only until the overview allows centering on the selected train", () => {
  const origin = new LngLat(-3, 40);
  const map = {
    easeTo,
    getZoom: (): number => 6,
    transform: {
      applyConstrain: (point: LngLat, zoom: number): { center: LngLat; zoom: number } => ({
        center: zoom >= 7 ? point : origin,
        zoom,
      }),
    },
  };
  centerTrain(map, train);
  expect(easeTo).toHaveBeenLastCalledWith({ center, zoom: 7 });
});
