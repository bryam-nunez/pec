import { type GeoJSONSource, type Point, Popup } from "maplibre-gl";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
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

  // A cluster may disappear while MapLibre is loading its members.
  const members = await source.getClusterLeaves(marker.id, marker.count, 0).catch(() => undefined);
  if (members?.length !== marker.count) return;
  const delays = members.map(({ properties }) => reports.get(properties?.id)?.delayMinutes ?? null);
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

export type TrainLayer = { update: (fleet: FleetSnapshot | null) => void };

export function createTrainLayer(source: GeoJSONSource): TrainLayer {
  const map = source.map;
  const preview = createPreview(source);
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

  function update(fleet: FleetSnapshot | null): void {
    preview.hide();
    refreshing = true;
    reports = new Map(fleet?.trains.map((train) => [train.id, train]));
    source.setData(trainPoints(fleet));
  }

  return { update };
}
