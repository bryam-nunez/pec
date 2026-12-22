import type { GeoJSONSource, Map as RailMap } from "maplibre-gl";
import { clearViewport } from "./train-camera";
import type { Coverage } from "@/app/interfaces/notice-board";

function features(data: Coverage): GeoJSON.FeatureCollection {
  const tracks: GeoJSON.Feature<GeoJSON.LineString>[] = data.paths.map((path) => ({
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: path.map((p) => [...p]) },
  }));
  const markers: GeoJSON.Feature<GeoJSON.Point>[] = data.points.map((point) => ({
    type: "Feature",
    properties: {},
    geometry: { type: "Point", coordinates: [...point] },
  }));
  return { type: "FeatureCollection", features: [...tracks, ...markers] };
}
export function paintNotice(map: RailMap, data: Coverage): () => void {
  const id = "notice-coverage";
  if (!map.getSource(id)) {
    map.addSource(id, { type: "geojson", data: features(data) });
    map.addLayer(
      {
        id: "notice-lines",
        source: id,
        type: "line",
        filter: ["==", ["geometry-type"], "LineString"],
        paint: { "line-color": "#e68b0b", "line-width": 5, "line-opacity": 0.85 },
      },
      "train-clusters",
    );
    map.addLayer({
      id: "notice-stops",
      source: id,
      type: "circle",
      filter: ["==", ["geometry-type"], "Point"],
      paint: {
        "circle-color": "#f59e0b",
        "circle-radius": 11,
        "circle-opacity": 0.35,
        "circle-stroke-width": 3,
        "circle-stroke-color": "#c26a00",
      },
    });
  } else map.getSource<GeoJSONSource>(id)?.setData(features(data));
  focusNotice(map, data);
  return (): void => {
    map.getSource<GeoJSONSource>(id)?.setData({ type: "FeatureCollection", features: [] });
  };
}

function focusNotice(map: RailMap, data: Coverage): void {
  const all = [...data.points, ...data.paths.flat()];
  if (all.length) {
    let west = 180,
      east = -180,
      south = 90,
      north = -90;
    for (const [x, y] of all) {
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
    const { width, height } = clearViewport(map);
    const desktop = width >= 660;
    map.fitBounds(
      [
        [west, south],
        [east, north],
      ],
      {
        padding: {
          left: desktop ? 368 : 32,
          right: 32,
          top: 60,
          bottom: desktop ? 65 : height * 0.52,
        },
        maxZoom: 14,
      },
    );
  }
}
