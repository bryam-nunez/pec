import type { GeoJSONSource, Map as RailMap, LayerSpecification } from "maplibre-gl";
import type { Station } from "@/app/interfaces/stations";
import { bands } from "../network";

export const counts = Object.fromEntries(
  bands.map((_, i) => ["band" + i, ["+", ["case", ["==", ["get", "band"], i], 1, 0]]]),
);
export const stationLayers: LayerSpecification[] = [
  {
    id: "station-focus",
    source: "stations",
    type: "circle",
    filter: ["==", ["get", "code"], ""],
    paint: {
      "circle-radius": 12,
      "circle-color": "#ffffff",
      "circle-stroke-width": 3,
      "circle-stroke-color": "#000000",
    },
  },
  {
    id: "station-focus-label",
    type: "symbol",
    source: "stations",
    filter: ["==", ["get", "code"], ""],
    layout: {
      "text-field": ["get", "name"],
      "text-size": 13,
      "text-anchor": "top",
      "text-offset": [0, 1.6],
      "text-allow-overlap": true,
    },
    paint: { "text-color": "#000000", "text-halo-color": "white", "text-halo-width": 2 },
  },
  {
    id: "stations",
    type: "circle",
    source: "stations",
    minzoom: 9,
    paint: {
      "circle-color": "white",
      "circle-stroke-color": "#525252",
      "circle-stroke-width": 2,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 3, 13, 6],
    },
  },
  {
    id: "route-stops",
    type: "circle",
    source: "stations",
    filter: ["==", ["get", "code"], ""],
    paint: {
      "circle-color": "#fff",
      "circle-stroke-color": "#cc460a",
      "circle-stroke-width": 2,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 2, 12, 5],
    },
  },
  {
    id: "station-labels",
    type: "symbol",
    source: "stations",
    minzoom: 11,
    layout: {
      "text-field": ["get", "name"],
      "text-size": 12,
      "text-anchor": "top",
      "text-offset": [0, 0.8],
    },
    paint: { "text-color": "#262626", "text-halo-color": "white", "text-halo-width": 2 },
  },
];

export function drawStations(map: RailMap, stations: Station[]): void {
  map.getSource<GeoJSONSource>("stations")?.setData({
    type: "FeatureCollection",
    features: stations.flatMap(({ code, name, point }) =>
      point
        ? [
            {
              type: "Feature",
              properties: { code, name },
              geometry: { type: "Point", coordinates: [...point] },
            },
          ]
        : [],
    ),
  });
}

function ring(
  ctx: CanvasRenderingContext2D,
  radius: number,
  properties: Record<string, unknown>,
): void {
  const total = Number(properties.point_count);
  let angle = -Math.PI / 2;
  ctx.lineWidth = 2;
  for (const [i, [, color]] of bands.entries()) {
    const count = Number(properties["band" + i]);
    if (!count) continue;
    const end = angle + (count / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, angle, end);
    ctx.strokeStyle = color;
    ctx.stroke();
    angle = end;
  }
}

// One transparent canvas draws the visible cluster arcs without a DOM node per train.
export function delayRings(map: RailMap): void {
  const canvas = document.createElement("canvas");
  canvas.className = "pointer-events-none absolute inset-0 h-full w-full";
  canvas.ariaHidden = "true";
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const container = map.getCanvasContainer();
  container.append(canvas);
  map.on("render", () => {
    if (!map.getLayer("train-clusters")) return;
    const base = map.getCanvas();
    if (canvas.width !== base.width) canvas.width = base.width;
    if (canvas.height !== base.height) canvas.height = base.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const focused = map.getGlobalState().focused === true;
    for (const feature of map.queryRenderedFeatures({ layers: ["train-clusters"] })) {
      if (feature.geometry.type !== "Point") continue;
      const [lng, lat] = feature.geometry.coordinates;
      const { x, y } = map.project([lng, lat]);
      const scale = canvas.width / base.clientWidth;
      ctx.save();
      ctx.globalAlpha = focused && !feature.properties.selected ? 0.32 : 1;
      ctx.scale(scale, scale);
      ctx.translate(x, y);
      const n = Number(feature.properties.point_count);
      ring(ctx, n >= 100 ? 19 : n >= 10 ? 16 : 14, feature.properties);
      ctx.restore();
    }
  });
  map.on("remove", () => canvas.remove());
}
