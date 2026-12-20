import { bands } from "../network";
import type { LayerSpecification } from "maplibre-gl";

// MapLibre adds point_count only to groups. A single train keeps its own ID.
export const trainLayers: LayerSpecification[] = [
  {
    id: "train-selection",
    type: "circle",
    source: "trains",
    filter: ["==", ["get", "selected"], 1],
    paint: {
      "circle-color": "#123c52",
      "circle-radius": [
        "step",
        ["coalesce", ["get", "point_count"], 1],
        10,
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
    type: "circle",
    source: "trains",
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": "#006e75",
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 4, 10, 6],
      "circle-stroke-color": [
        "to-color",
        ["at", ["get", "band"], ["literal", bands.map(([, color]) => color)]],
      ],
      "circle-stroke-width": 3,
    },
  },
  {
    id: "train-clusters",
    type: "circle",
    source: "trains",
    filter: ["has", "point_count"],
    paint: {
      "circle-color": "#006e75",
      "circle-radius": ["step", ["get", "point_count"], 12, 10, 14, 100, 17],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 2,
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
    paint: { "text-color": "#ffffff" },
  },
];
