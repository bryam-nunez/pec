import { type GeoJSONSource, type Point, Popup } from "maplibre-gl";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
import type { RailPath } from "@/app/interfaces/rail-path";
import { selectGroup, type TrainSelection } from "../train-selection";
import { trackFeatures } from "./track-features";
import { trainPoints } from "./train-points";
import { formatDelay, summarizeDelays } from "./train-preview";

type Reports = ReadonlyMap<string, TrainPosition>;
type Marker = { location: [number, number] } & ({ id: string } | { id: number; count: number });
type Preview = {
  hide: () => void;
  show: (point: Point, reports: Reports) => Promise<void>;
};

function markerAt(source: GeoJSONSource, point: Point): Marker | undefined {
  const layers = ["train-positions", "train-clusters"];
  const feature = source.map.queryRenderedFeatures(point, { layers }).at(0);
  if (feature?.geometry.type !== "Point") return;
  const [lng, lat] = feature.geometry.coordinates;
  const location: [number, number] = [lng, lat];
  const id: unknown = feature.properties.cluster_id;
  const count: unknown = feature.properties.point_count;
  if (typeof id === "number" && typeof count === "number") return { id, count, location };
  if (typeof feature.id === "string") return { id: feature.id, location };
}

async function memberIds(source: GeoJSONSource, marker: Marker): Promise<string[] | undefined> {
  if (!("count" in marker)) return [marker.id];
  // MapLibre can replace a cluster while its members are loading.
  const members = await source.getClusterLeaves(marker.id, marker.count, 0).catch(() => undefined);
  if (members?.length !== marker.count) return;
  const ids: string[] = [];
  for (const member of members) {
    const id: unknown = member.properties?.id;
    if (typeof id !== "string") return;
    ids.push(id);
  }
  return ids;
}

async function previewText(
  source: GeoJSONSource,
  marker: Marker,
  reports: Reports,
): Promise<string | undefined> {
  if (!("count" in marker)) {
    const train = reports.get(marker.id);
    if (train) return `${train.trainCode}\n${formatDelay(train.delayMinutes)}`;
    return;
  }

  const ids = await memberIds(source, marker);
  if (!ids) return;
  const delays = ids.map((id) => reports.get(id)?.delayMinutes ?? null);
  const { total, late, worstDelay } = summarizeDelays(delays);
  const runningLate = late === null ? "Running late Unknown" : `${late} running late`;
  const worst = worstDelay === null ? "Unknown" : `${worstDelay} min`;
  return `${total} trains\n${runningLate}\nWorst delay ${worst}`;
}

function createPreview(source: GeoJSONSource): Preview {
  const popup = new Popup({
    className: "train-preview",
    closeButton: false,
    closeOnClick: false,
    focusAfterOpen: false,
    offset: 20,
  });
  let active: Marker | undefined;

  function hide(): void {
    active = undefined;
    popup.remove();
  }

  async function show(point: Point, reports: Reports): Promise<void> {
    const marker = markerAt(source, point);
    if (active?.id === marker?.id) return;
    hide();
    if (!marker) return;
    active = marker;

    const text = await previewText(source, marker, reports);
    // Leaving, moving or replacing the fleet invalidates an outstanding lookup.
    if (active !== marker) return;
    if (!text) return hide();
    popup.setLngLat(marker.location).setText(text).addTo(source.map);
    popup.getElement().setAttribute("role", "tooltip");
  }

  return { hide, show };
}

type Select = (selection: TrainSelection) => void;

function createPicker(
  source: GeoJSONSource,
  onSelect: Select,
): {
  pick: (point: Point) => Promise<void>;
  cancel: () => void;
} {
  let pending: Marker | undefined;

  function cancel(): void {
    pending = undefined;
  }

  async function pick(point: Point): Promise<void> {
    const marker = markerAt(source, point);
    pending = marker;
    if (!marker) return onSelect(selectGroup([]));
    const ids = await memberIds(source, marker);
    if (ids && pending === marker) onSelect(selectGroup(ids));
  }

  return { pick, cancel };
}

export type TrainLayer = {
  highlight: (path?: RailPath | null) => void;
  update: (fleet: FleetSnapshot | null, selection: TrainSelection) => void;
};

export function createTrainLayer(source: GeoJSONSource, onSelect: Select): TrainLayer {
  const map = source.map;
  const preview = createPreview(source);
  const picker = createPicker(source, onSelect);
  let reports: Reports = new Map();
  let pointer: Point | undefined;
  let refreshing = false;

  function dismiss(): void {
    pointer = undefined;
    preview.hide();
  }

  map.on("mouseout", dismiss);
  map.on("movestart", dismiss);
  map.on("remove", dismiss);
  map.on("movestart", picker.cancel);
  map.on("remove", picker.cancel);
  map.on("click", ({ point }) => {
    dismiss();
    if (!refreshing) void picker.pick(point);
  });
  map.on("mousemove", ({ point }) => {
    if (map.isMoving()) return;
    pointer = point;
    if (!refreshing) void preview.show(point, reports);
  });

  // Recheck the stationary pointer once the new cluster IDs have been drawn.
  map.on("render", () => {
    if (!refreshing || !map.isSourceLoaded(source.id)) return;
    refreshing = false;
    if (pointer) void preview.show(pointer, reports);
  });

  function update(fleet: FleetSnapshot | null, selection: TrainSelection): void {
    picker.cancel();
    preview.hide();
    refreshing = true;
    reports = new Map(fleet?.trains.map((train) => [train.id, train]));
    source.setData(trainPoints(fleet, selection));
  }

  function highlight(path?: RailPath | null): void {
    map.getSource<GeoJSONSource>("journey")?.setData(trackFeatures(path));
  }
  return { update, highlight };
}
