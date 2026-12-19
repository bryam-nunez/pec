import type { Coordinate, RailPath } from "@/app/interfaces/rail-path";

type Properties = { estimated: boolean };
type Track = GeoJSON.Feature<GeoJSON.LineString, Properties>;

function segment(points: readonly Coordinate[], estimated: boolean): Track {
  return {
    type: "Feature",
    properties: { estimated },
    geometry: { type: "LineString", coordinates: points.map(([x, y]) => [x, y]) },
  };
}

export function trackFeatures(
  path?: RailPath | null,
): GeoJSON.FeatureCollection<GeoJSON.LineString, Properties> {
  const features: Track[] = [];
  let previous: Coordinate | undefined;
  for (const section of path?.sections ?? []) {
    const start = section[0];
    if (previous && (previous[0] !== start[0] || previous[1] !== start[1])) {
      features.push(segment([previous, start], true));
    }
    features.push(segment(section, false));
    previous = section.at(-1);
  }
  return { type: "FeatureCollection", features };
}
