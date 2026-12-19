import { Point } from "maplibre-gl";
import { expect, test, vi } from "vite-plus/test";
import { createPicker, type Marker } from "./train-picker";

const point = new Point(50, 80);
const cluster: Marker = { id: 21, count: 5, location: [-3.7, 40.41] };
const single: Marker = { id: "c-02", location: cluster.location };
const map = {
  getZoom: vi.fn<() => number>(() => 6),
  easeTo: vi.fn<(options: { center: [number, number]; zoom: number }) => void>(),
};
const source = {
  map,
  getClusterExpansionZoom: vi.fn<(id: number) => Promise<number>>(async () => 12),
};

test("clicking a cluster centers its next split and only a dot opens details", async () => {
  const select = vi.fn<(id: string | null) => void>();
  const marker = vi.fn<() => Marker>(() => cluster);
  const picker = createPicker(source, marker, select, () => undefined);
  await picker.pick(point, false);
  expect(map.easeTo).toHaveBeenCalledWith({ center: cluster.location, zoom: 12 });
  expect(select).not.toHaveBeenCalled();
  marker.mockReturnValueOnce(single);
  await picker.pick(point, false);
  expect(select).toHaveBeenCalledWith(single.id);
});

test("shared positions reach station scale before offering a choice", async () => {
  const offer = vi.fn<(point: Point) => void>();
  const select = vi.fn<(id: string | null) => void>();
  const picker = createPicker(source, () => cluster, select, offer);
  source.getClusterExpansionZoom.mockResolvedValueOnce(23);
  await picker.pick(point, false);
  expect(map.easeTo).toHaveBeenLastCalledWith({ center: cluster.location, zoom: 14.5 });
  expect(offer).not.toHaveBeenCalled();
  map.getZoom.mockReturnValueOnce(14.5);
  await picker.pick(point, false);
  expect(offer).toHaveBeenCalledWith(point);
  map.getZoom.mockReturnValueOnce(17);
  await picker.pick(point, false);
  expect(offer).toHaveBeenCalledTimes(2);
  expect(select).not.toHaveBeenCalled();
});

test("recheck a refreshed cluster and ignore obsolete clicks", async () => {
  const select = vi.fn<(id: string | null) => void>();
  const marker = vi.fn<() => Marker>(() => cluster);
  const picker = createPicker(source, marker, select, () => undefined);
  map.easeTo.mockClear();
  await picker.pick(point, true);
  expect(map.easeTo).not.toHaveBeenCalled();
  marker.mockReturnValueOnce({ ...cluster, id: 42 });
  await picker.resume();
  expect(source.getClusterExpansionZoom).toHaveBeenLastCalledWith(42);
  await picker.pick(point, true);
  marker.mockReturnValueOnce(single);
  await picker.resume();
  const pending = picker.pick(point, false);
  picker.cancel();
  await pending;
  expect(map.easeTo).toHaveBeenCalledTimes(1);
  expect(select).not.toHaveBeenCalled();
});

test("a fleet refresh during expansion retries against the new cluster ID", async () => {
  const marker = vi.fn<() => Marker>(() => cluster);
  const picker = createPicker(
    source,
    marker,
    () => undefined,
    () => undefined,
  );
  map.easeTo.mockClear();
  const first = picker.pick(point, false);
  picker.invalidate();
  await first;
  expect(map.easeTo).not.toHaveBeenCalled();
  marker.mockReturnValueOnce({ ...cluster, id: 64 });
  await picker.resume();
  expect(source.getClusterExpansionZoom).toHaveBeenLastCalledWith(64);
  expect(map.easeTo).toHaveBeenCalledTimes(1);
});
