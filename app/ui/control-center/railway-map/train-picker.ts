import type { GeoJSONSource, Point } from "maplibre-gl";
import type { TrainSelection } from "../train-selection";

// Keep the station and surrounding streets visible when exploring a cluster.
export const stationZoom = 14.5;

export type Marker = { location: [number, number] } & (
  | { id: string }
  | { id: number; count: number }
);
type Picker = {
  pick: (point: Point, refreshing: boolean) => Promise<void>;
  resume: () => Promise<void>;
  invalidate: () => void;
  cancel: () => void;
};
type Source = Pick<GeoJSONSource, "getClusterExpansionZoom"> & {
  map: {
    getZoom: () => number;
    easeTo: (options: { center: [number, number]; zoom: number }) => void;
  };
};

export function createPicker(
  source: Source,
  markerAt: (point: Point) => Marker | undefined,
  onSelect: (selection: TrainSelection) => void,
  show: (point: Point) => void,
): Picker {
  let pending: { point: Point } | undefined;
  let deferred: Point | undefined;

  function invalidate(): void {
    if (pending) deferred = pending.point;
    pending = undefined;
  }

  function cancel(): void {
    pending = undefined;
    deferred = undefined;
  }

  async function expand(point: Point, marker = markerAt(point)): Promise<void> {
    deferred = undefined;
    if (!marker || !("count" in marker)) return;
    const map = source.map;
    if (map.getZoom() >= stationZoom) return show(point);
    const request = { point };
    pending = request;
    const zoom = await source.getClusterExpansionZoom(marker.id).catch(() => undefined);
    if (pending !== request) return;
    pending = undefined;
    if (zoom === undefined) return;
    map.easeTo({ center: marker.location, zoom: Math.min(zoom, stationZoom) });
  }

  async function pick(point: Point, refreshing: boolean): Promise<void> {
    cancel();
    const marker = markerAt(point);
    if (!marker) return onSelect(null);
    if (!("count" in marker)) return onSelect(marker.id);
    onSelect(null);
    if (refreshing) deferred = point;
    else await expand(point, marker);
  }

  async function resume(): Promise<void> {
    // Recheck the point because a replacement cluster has a new ID.
    if (deferred) await expand(deferred);
  }

  return { pick, resume, invalidate, cancel };
}
