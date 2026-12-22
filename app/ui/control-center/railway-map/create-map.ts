import { counts, stationLayers, delayRings } from "./overlays";
import { layers, DARK, LIGHT } from "@protomaps/basemaps";
import {
  type LayerSpecification,
  type LineLayerSpecification,
  addProtocol,
  AttributionControl,
  LngLat,
  LngLatBounds,
  Map,
  NavigationControl,
  ScaleControl,
} from "maplibre-gl";
import { Protocol } from "pmtiles";
import { trainLayers, addTrainIcons } from "./train-layers";
import { trainPoints } from "./train-points";

// Register once when the browser loads this module, across React remounts.
addProtocol("pmtiles", new Protocol().tile);

// The local overview fills the zoom levels where the basemap omits tracks.
function railwayLayers(dark: boolean): LineLayerSpecification[] {
  const paint: LineLayerSpecification["paint"] = {
    "line-opacity": ["case", ["==", ["global-state", "focused"], true], 0.28, 1],
    "line-color": dark ? "#93aec9" : "#405678",
    "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.85, 8, 1.4, 11, 1.8, 16, 3],
  };
  return [
    { id: "rail-overview", type: "line", source: "railways", maxzoom: 11, paint },
    {
      id: "rail-tracks",
      type: "line",
      source: "spain",
      "source-layer": "roads",
      minzoom: 11,
      filter: ["all", ["==", "kind", "rail"], ["==", "kind_detail", "rail"], ["!has", "service"]],
      paint,
    },
  ];
}

// Keep city names while omitting symbols that need an external sprite.
function basemapLayers(dark: boolean): LayerSpecification[] {
  const style = layers("spain", dark ? DARK : LIGHT, { lang: "en" });
  const visible = style.filter((layer) => {
    if (layer.id === "roads_rail") return false;
    if (layer.type !== "symbol" || !layer.layout?.["icon-image"]) return true;
    if (layer.id !== "places_locality") return false;
    delete layer.layout["icon-image"];
    return true;
  });
  if (dark) {
    for (const layer of visible) {
      if (layer.type === "symbol" && layer.paint) {
        layer.paint["text-color"] = layer.id === "places_locality" ? "#cdd2d7" : "#a3aab1";
      }
    }
  }
  // Keep the tracks above roads and below place labels.
  const labels = visible.findIndex((layer) => layer.type === "symbol");
  visible.splice(
    labels,
    0,
    ...railwayLayers(dark),
    {
      id: "estimated-track",
      type: "line",
      source: "journey",
      filter: ["==", ["get", "estimated"], true],
      paint: {
        "line-color": dark ? "#ffac74" : "#cc460a",
        "line-width": ["interpolate", ["linear"], ["zoom"], 5, 2, 16, 4],
        "line-dasharray": [2, 2],
      },
    },
    {
      id: "selected-track",
      filter: ["==", ["get", "estimated"], false],
      type: "line",
      source: "journey",
      layout: { "line-join": "round", "line-cap": "butt" },
      paint: {
        "line-color": dark ? "#ffac74" : "#cc460a",
        "line-width": ["interpolate", ["linear"], ["zoom"], 5, 3, 10, 5, 16, 8],
      },
    },
  );
  return visible;
}

const nightColors: Record<string, Record<string, string>> = {
  "train-clusters": { "circle-color": "#303638" },
  "train-counts": { "text-color": "#f4f6ed" },
  "train-selection": { "circle-color": "#ffffff" },
  stations: { "circle-color": "#24282b", "circle-stroke-color": "#c4c4c4" },
  "route-stops": { "circle-color": "#24282b", "circle-stroke-color": "#ffac74" },
  "station-focus": { "circle-color": "#24282b", "circle-stroke-color": "#ffffff" },
  "station-labels": { "text-color": "#dddddd", "text-halo-color": "#24282b" },
  "station-focus-label": { "text-color": "#ffffff", "text-halo-color": "#24282b" },
};

function mapLayers(dark: boolean): LayerSpecification[] {
  const overlays = [...stationLayers, ...trainLayers];
  if (!dark) return [...basemapLayers(false), ...overlays];
  const night = overlays.map((layer) => ({
    ...layer,
    paint: { ...layer.paint, ...nightColors[layer.id] },
  }));
  return [...basemapLayers(true), ...night];
}

// Change paint in place so live sources, filters and train icons survive a theme switch.
export function setMapTheme(map: Map, dark: boolean): void {
  for (const layer of mapLayers(dark)) {
    for (const [key, value] of Object.entries(layer.paint ?? {})) {
      if (key.endsWith("-color")) map.setPaintProperty(layer.id, key, value);
    }
  }
}

const mainland = new LngLatBounds([-9.31, 35.99], [3.33, 43.8]);

function fitMainland(map: Map): void {
  // The canvas extends under the panels. Keep the camera inside the clear grid cell.
  const canvas = map.getContainer();
  const area = canvas.parentElement;
  if (area) {
    const top = area.offsetTop;
    map.setPadding({
      top,
      left: 0,
      right: Math.max(0, canvas.clientWidth - area.clientWidth),
      bottom: Math.max(0, canvas.clientHeight - area.clientHeight - top),
    });
  }
  const overview = map.cameraForBounds(mainland, { padding: 18 });
  if (!overview?.center || overview.zoom === undefined) return;

  const atOverview = map.getZoom() <= map.getMinZoom();
  const origin = LngLat.convert(overview.center);
  const minimum = overview.zoom;
  map.setTransformConstrain((point, requestedZoom) => {
    const zoom = Math.max(minimum, Math.min(requestedZoom, map.getMaxZoom()));
    // At the overview the camera is fixed. Zooming in unlocks panning.
    const travel = 1 - 2 ** (minimum - zoom);

    const lat = clamp(point.lat, origin.lat, [mainland.getSouth(), mainland.getNorth()], travel);
    const [west, east] = longitudeRange(lat);
    const lng = clamp(point.lng, origin.lng, [mainland.getWest(), mainland.getEast()], travel);
    return { center: new LngLat(Math.max(west, Math.min(lng, east)), lat), zoom };
  });
  map.setMinZoom(minimum);
  if (atOverview || map.getZoom() <= minimum) map.jumpTo({ center: origin, zoom: minimum });
}

// A simplified camera envelope, not a political boundary. Interpolate between
// [latitude, west, east] so a drag along the coast never jumps between bands.
const limits: [number, number, number][] = [
  [35.99, -5.7, -5.3],
  [36.55, -6.45, -2.35],
  [37.2, -7.45, -1.65],
  [37.65, -7.55, -0.65],
  [38.8, -7.4, 0.26],
  [39.6, -7.55, 0.02],
  [40, -7.05, 0.28],
  [40.9, -6.95, 1.05],
  [41.3, -6.8, 2.25],
  [41.85, -6.9, 3.33],
  [42, -8.95, 3.33],
  [42.45, -9.31, 3.33],
  [42.9, -9.31, 0.8],
  [43.4, -9.31, -1.75],
  [43.8, -7.8, -5.8],
];

function longitudeRange(lat: number): [number, number] {
  for (let i = 1; i < limits.length; i++) {
    const [north, west, east] = limits[i];
    if (lat > north) continue;
    const [south, startWest, startEast] = limits[i - 1];
    const fraction = (lat - south) / (north - south);
    return [startWest + (west - startWest) * fraction, startEast + (east - startEast) * fraction];
  }
  return [-7.8, -5.8];
}

function clamp(
  value: number,
  origin: number,
  [low, high]: [number, number],
  travel: number,
): number {
  return Math.max(
    origin + (low - origin) * travel,
    Math.min(value, origin + (high - origin) * travel),
  );
}

export function createMap(container: HTMLElement): Map {
  const archive = new URL("/maps/spain.pmtiles", window.location.origin);
  const maxZoom = 22;
  const map = new Map({
    container,
    attributionControl: false,
    maxZoom,
    maxPitch: 0,
    dragRotate: false,
    touchPitch: false,
    renderWorldCopies: false,
    style: {
      version: 8,
      state: { focused: { default: false } },
      transition: {
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 240,
      },
      sources: mapSources(archive, maxZoom),
      layers: mapLayers(Boolean(container.closest(".dark"))),
    },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  fitMainland(map);
  // Collapsing the assistant changes the clear area while the canvas stays full width.
  const area = container.parentElement;
  if (area) {
    const observer = new ResizeObserver(() => fitMainland(map));
    observer.observe(area);
    void map.once("remove", () => observer.disconnect());
  }
  addControls(map);
  return map;
}

function addControls(map: Map): void {
  void map.once("load", () => addTrainIcons(map));
  delayRings(map);
  // MapLibre prepends bottom controls, placing the credits before the scale.
  map.addControl(new ScaleControl({ maxWidth: 72 }), "bottom-left");
  map.addControl(
    new AttributionControl({
      compact: false,
      customAttribution:
        '<a href="https://maplibre.org/" target="_blank" rel="noopener">MapLibre</a>',
    }),
    "bottom-left",
  );
  map.addControl(new NavigationControl({ showCompass: false }));
}

function mapSources(
  archive: URL,
  maxZoom: number,
): import("maplibre-gl").StyleSpecification["sources"] {
  return {
    journey: {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
      tolerance: 0,
    },
    stations: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    trains: {
      type: "geojson",
      data: trainPoints(null),
      promoteId: "id",
      cluster: true,
      clusterRadius: 36,
      // A group inherits the selection ring if any member is selected.
      clusterProperties: { ...counts, selected: ["max", ["coalesce", ["get", "selected"], 0]] },
      // Keep shared positions counted at the closest camera zoom.
      clusterMaxZoom: maxZoom,
      maxzoom: maxZoom + 1,
    },
    railways: { type: "geojson", data: "/maps/railways.geojson", maxzoom: 10 },
    spain: {
      type: "vector",
      url: `pmtiles://${archive.href}`,
      attribution:
        '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
    },
  };
}
