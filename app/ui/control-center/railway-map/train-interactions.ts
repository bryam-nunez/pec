import { centerTrain, clearViewport } from "./train-camera";
import { createPicker, stationZoom, type Marker } from "./train-picker";
import { type GeoJSONSource, type Point, Popup } from "maplibre-gl";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
import type { RailPath } from "@/app/interfaces/rail-path";
import { type ClusterChoices, type TrainSelection } from "../train-selection";
import { trackFeatures } from "./track-features";
import { trainPoints } from "./train-points";
import { trainLabel } from "../train-label";
import { summarizeDelays } from "./train-preview";

type Reports = ReadonlyMap<string, TrainPosition>;
type PreviewHandlers = {
  offer: (choices?: ClusterChoices) => void;
  highlightDelay: (minutes?: number | null) => void;
};
type Preview = {
  invalidate: () => void;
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

function trainPreview(train: TrainPosition): HTMLElement {
  const { badge, style, destination, next, delay, reference } = trainLabel(
    train,
    document.documentElement.lang === "es" ? "es" : "en",
  );
  const card = document.createElement("div");
  const heading = document.createElement("strong");
  if (badge) {
    const tag = document.createElement("span");
    tag.className = "mr-2 rounded px-1.5 py-0.5 text-xs font-bold";
    Object.assign(tag.style, style);
    tag.textContent = badge;
    heading.append(tag, " ");
  }
  heading.append(destination);
  card.append(heading, "\n", [next, delay].filter(Boolean).join(" · "));
  if (reference) {
    const detail = document.createElement("div");
    detail.className = "text-xs text-muted-foreground";
    detail.textContent = reference;
    card.append(detail);
  }
  return card;
}

async function previewContent(
  source: GeoJSONSource,
  marker: Marker,
  reports: Reports,
): Promise<{ element: HTMLElement; delay?: number | null } | undefined> {
  if (!("count" in marker)) {
    const train = reports.get(marker.id);
    if (train) return { element: trainPreview(train), delay: train.delayMinutes };
    return;
  }

  const ids = await memberIds(source, marker);
  if (!ids) return;
  const delays = ids.map((id) => reports.get(id)?.delayMinutes ?? null);
  const { total, late, worstDelay } = summarizeDelays(delays);
  const runningLate = late === null ? "Running late Unknown" : `${late} running late`;
  const spanish = document.documentElement.lang === "es";
  const unknown = spanish ? "Sin datos" : "Unknown";
  const worst = worstDelay === null ? unknown : `${worstDelay} min`;
  const summary = document.createElement("div");
  const retrasos = late === null ? "Retrasos sin datos" : `${late} con retraso`;
  summary.textContent = spanish
    ? `${total} trenes\n${retrasos}\nRetraso máximo ${worst}`
    : `${total} trains\n${runningLate}\nWorst delay ${worst}`;
  return { element: summary };
}

function createPreview(source: GeoJSONSource, { offer, highlightDelay }: PreviewHandlers): Preview {
  const popup = new Popup({
    className: "train-preview",
    closeButton: false,
    closeOnClick: false,
    focusAfterOpen: false,
    offset: 20,
  });
  let active: Marker | undefined;

  function invalidate(): void {
    if (active) highlightDelay(undefined);
    active = undefined;
    popup.remove();
  }

  function hide(): void {
    invalidate();
    offer();
  }

  async function show(point: Point, reports: Reports): Promise<void> {
    const marker = markerAt(source, point);
    if (!marker) return hide();
    if (active?.id === marker.id) return;
    invalidate();
    active = marker;

    const map = source.map;
    if ("count" in marker && map.getZoom() >= stationZoom) {
      const ids = await memberIds(source, marker);
      if (active !== marker) return;
      if (!ids) return hide();
      const { x, y } = map.project(marker.location);
      const { top, height } = clearViewport(map);
      return offer({ ids: new Set(ids), x, y: y - top, above: y - top > height / 2 });
    }
    offer();
    const content = await previewContent(source, marker, reports);
    // Leaving, moving or replacing the fleet invalidates an outstanding lookup.
    if (active !== marker) return;
    if (!content) return hide();
    highlightDelay(content.delay);
    popup.setLngLat(marker.location).setDOMContent(content.element).addTo(source.map);
    popup.getElement().setAttribute("role", "tooltip");
  }

  return { hide, show, invalidate };
}

type Select = (selection: TrainSelection) => void;

export type TrainLayer = {
  map: GeoJSONSource["map"];
  centerStation: (longitude: number, latitude: number) => void;

  reset: () => void;
  select: (id: TrainSelection, position?: TrainPosition) => void;
  dismiss: () => void;
  highlight: (path?: RailPath | null) => void;
  follow: (train: Pick<TrainPosition, "longitude" | "latitude">) => void;
  update: (
    fleet: FleetSnapshot | null,
    selection: TrainSelection,
    headings: ReadonlyMap<string, number>,
  ) => void;
};

function bindDismissal(source: GeoJSONSource, dismiss: () => void, cancel: () => void): void {
  const map = source.map;
  map.on("mouseout", ({ originalEvent }) => {
    const next = originalEvent.relatedTarget;
    if (!(next instanceof Element && next.closest("[data-train-choices]"))) dismiss();
  });
  map.on("movestart", dismiss);
  map.on("remove", dismiss);
  map.on("movestart", cancel);
  map.on("remove", cancel);
}

function bindClicks(
  source: GeoJSONSource,
  dismiss: () => void,
  hover: (point: Point) => void,
  pick: (point: Point) => void,
): void {
  const map = source.map;
  map.on("click", ({ point }) => {
    dismiss();
    pick(point);
  });
  map.on("mousemove", ({ point }) => {
    if (map.isMoving()) return;
    hover(point);
  });
}

function homeAction(
  source: GeoJSONSource,
  dismiss: () => void,
  cancel: () => void,
  select: Select,
): () => void {
  return (): void => {
    cancel();
    dismiss();
    select(null);
    const map = source.map;
    // The minimum zoom locks the center to the current viewport's mainland overview.
    const overview = map.transform.applyConstrain(map.getCenter(), map.getMinZoom());
    map.easeTo({ ...overview, bearing: 0, pitch: 0, duration: 800 });
  };
}

export function createTrainLayer(
  source: GeoJSONSource,
  onSelect: Select,
  handlers: PreviewHandlers,
  cardArea: HTMLElement,
): TrainLayer {
  const map = source.map;
  const preview = createPreview(source, handlers);
  const picker = createPicker(source, (point) => markerAt(source, point), select, hover);
  let reports: Reports = new Map();
  let pointer: Point | undefined;
  let refreshing = false;
  function select(id: TrainSelection, position?: TrainPosition): void {
    const train = position ?? (id && reports.get(id));
    if (train) centerTrain(map, train, cardArea, position ? 12 : 8);
    onSelect(id);
  }

  function dismiss(): void {
    pointer = undefined;
    preview.hide();
  }

  function hover(point: Point): void {
    pointer = point;
    if (!refreshing) void preview.show(point, reports);
  }

  bindDismissal(source, dismiss, picker.cancel);
  bindClicks(source, dismiss, hover, (point) => void picker.pick(point, refreshing));
  // Recheck the stationary pointer once the new cluster IDs have been drawn.
  map.on("render", () => {
    if (!refreshing || !map.isSourceLoaded(source.id)) return;
    refreshing = false;
    void picker.resume();
    if (pointer) void preview.show(pointer, reports);
  });

  const update: TrainLayer["update"] = (fleet, selection, headings): void => {
    picker.invalidate();
    preview.invalidate();
    refreshing = true;
    reports = new Map(fleet?.trains.map((train) => [train.id, train]));
    map.setGlobalStateProperty("focused", !!selection);
    source.setData(trainPoints(fleet, selection, headings));
  };

  const reset = homeAction(source, dismiss, picker.cancel, onSelect);
  return { ...mapActions(source, cardArea), select, update, dismiss, reset };
}

function mapActions(
  source: GeoJSONSource,
  cardArea: HTMLElement,
): Pick<TrainLayer, "map" | "centerStation" | "highlight" | "follow"> {
  const { map } = source;
  return {
    map,
    centerStation: (longitude, latitude) => centerTrain(map, { longitude, latitude }, cardArea, 12),
    follow: (train) => centerTrain(map, train, cardArea),
    highlight: drawPath.bind(null, source),
  };
}

function drawPath(source: GeoJSONSource, path?: RailPath | null): void {
  source.map.getSource<GeoJSONSource>("journey")?.setData(trackFeatures(path));
}
