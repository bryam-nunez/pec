import { bands } from "../network";
import type { LayerSpecification, Map as RailMap } from "maplibre-gl";

const focusOpacity = [
  "case",
  ["all", ["==", ["global-state", "focused"], true], ["!=", ["get", "selected"], 1]],
  0.32,
  1,
] satisfies import("maplibre-gl").ExpressionSpecification;

// MapLibre adds point_count only to groups. A single train keeps its own ID.
export const trainLayers: LayerSpecification[] = [
  {
    id: "train-selection",
    type: "circle",
    source: "trains",
    filter: ["==", ["get", "selected"], 1],
    paint: {
      "circle-color": "#000000",
      "circle-radius": [
        "step",
        ["coalesce", ["get", "point_count"], 1],
        13,
        2,
        17,
        10,
        19,
        100,
        22,
      ],
    },
  },
  {
    id: "train-positions",
    paint: { "icon-opacity": focusOpacity },
    type: "symbol",
    source: "trains",
    filter: ["!", ["has", "point_count"]],
    layout: {
      "icon-image": [
        "concat",
        ["case", ["has", "heading"], "arrow-", "diamond-"],
        ["to-string", ["get", "band"]],
      ],
      "icon-rotate": ["coalesce", ["get", "heading"], 0],
      "icon-rotation-alignment": "map",
      "icon-size": ["interpolate", ["linear"], ["zoom"], 4, 0.84, 10, 1.08],
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
    },
  },
  {
    id: "train-clusters",
    type: "circle",
    source: "trains",
    filter: ["has", "point_count"],
    paint: {
      "circle-color": "#f4f6ed",
      "circle-opacity": focusOpacity,
      "circle-radius": ["step", ["get", "point_count"], 14, 10, 16, 100, 19],
    },
  },
  {
    id: "train-counts",
    type: "symbol",
    source: "trains",
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["to-string", ["get", "point_count"]],
      "text-size": 13,
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: { "text-color": "#303a34", "text-opacity": focusOpacity },
  },
];

// Build the small icon atlas once per map. MapLibre rotates each arrow at render time.
export function addTrainIcons(map: RailMap): void {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);
  ctx.lineJoin = "round";
  const arrow = new Path2D("M12 2 L20 20 L12 16 L4 20 Z");
  const diamond = new Path2D("M12 5 L19 12 L12 19 L5 12 Z");
  for (const [index, [, color]] of bands.entries()) {
    for (const [name, path] of [
      ["arrow-", arrow],
      ["diamond-", diamond],
    ] as const) {
      ctx.clearRect(0, 0, 24, 24);
      ctx.strokeStyle = "white";
      ctx.lineWidth = 4;
      ctx.stroke(path);
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = 1.6;
      ctx.stroke(path);
      ctx.fillStyle = color;
      ctx.fill(path);
      map.addImage(name + index, ctx.getImageData(0, 0, 48, 48), { pixelRatio: 2 });
    }
  }
}
