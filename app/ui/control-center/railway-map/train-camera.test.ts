import { LngLat, type PaddingOptions } from "maplibre-gl";
import { expect, test, vi } from "vite-plus/test";
import { centerTrain } from "./train-camera";

const train = { longitude: -3.6896, latitude: 40.4065 };
const center = new LngLat(train.longitude, train.latitude);
const leftCard = { offsetLeft: 16, offsetWidth: 320, offsetTop: 16 };
const bottomCard = { offsetLeft: 8, offsetWidth: 374, offsetTop: 240 };
const easeTo = vi.fn<(options: { center: LngLat; zoom: number }) => void>();

test("center a repeated selection without resetting the passenger's zoom", () => {
  const map = {
    easeTo,
    getContainer: (): { clientWidth: number; clientHeight: number } => ({
      clientWidth: 980,
      clientHeight: 700,
    }),
    getPadding: (): PaddingOptions => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    getZoom: (): number => 15,
    transform: {
      applyConstrain: (point: LngLat, zoom: number): { center: LngLat; zoom: number } => ({
        center: point,
        zoom,
      }),
    },
  };
  centerTrain(map, train, leftCard);
  centerTrain(map, train, leftCard);
  expect(easeTo).toHaveBeenCalledTimes(2);
  expect(easeTo).toHaveBeenLastCalledWith({ center, duration: 650, zoom: 15, offset: [168, 0] });
});

test("center above the bottom card even when the canvas also extends behind the assistant", () => {
  const origin = new LngLat(-3, 40);
  const map = {
    easeTo,
    getContainer: (): { clientWidth: number; clientHeight: number } => ({
      clientWidth: 840,
      clientHeight: 700,
    }),
    getPadding: (): PaddingOptions => ({ top: 70, bottom: 70, left: 0, right: 450 }),
    getZoom: (): number => 6,
    transform: {
      applyConstrain: (point: LngLat, zoom: number): { center: LngLat; zoom: number } => ({
        center: zoom >= 7 ? point : origin,
        zoom,
      }),
    },
  };
  centerTrain(map, train, bottomCard);
  expect(easeTo).toHaveBeenLastCalledWith({ center, duration: 650, zoom: 7, offset: [0, -160] });
});
