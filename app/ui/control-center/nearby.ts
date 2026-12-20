import type { Station } from "@/app/interfaces/stations";
import type { Coordinate } from "@/app/interfaces/rail-path";
import type { MapTarget } from "./map-commands";
import { normalize, type Filter } from "./network";
import { stationChoice } from "./chat-station";
import { kilometres } from "@/app/interfaces/nearby";

function center(place: string, target: MapTarget): Station | string {
  const key = normalize(place);
  if (key === "madrid")
    return (
      target.stations.find((s) => s.code === "18000" && s.point) ?? {
        code: "18000",
        name: "Madrid-Atocha",
        point: [-3.6894391, 40.4066191],
      }
    );
  const matches = target.stations.filter((s) => s.point && normalize(s.name.split("-")[0]) === key);
  const first = matches[0]?.point;
  if (
    first &&
    matches.length > 1 &&
    matches.every((s) => s.point && kilometres(first, s.point) < 30)
  ) {
    const points = matches.flatMap((s) => (s.point ? [s.point] : []));
    const mean = (axis: 0 | 1): number =>
      points.reduce((sum, p) => sum + p[axis], 0) / points.length;
    return { code: key, name: place + " station center", point: [mean(0), mean(1)] };
  }
  return stationChoice(place, target.stations, target.trains);
}

export function nearby(place: string, radiusKm: number, target: MapTarget): string {
  if (target.available === false) return "Fleet positions are unavailable. The map is unchanged.";
  const station = center(place, target);
  if (typeof station === "string") return station;
  const point = station.point;
  if (!point) return "No local coordinates are available for " + station.name + ".";
  const label = radiusKm + " km around " + station.name;
  const filter: Filter = { field: "Nearby", value: label, area: { point, radiusKm } };
  target.apply([filter]);
  if (target.panel && !target.panel.visibility.Trains)
    target.panel.setVisibility({ ...target.panel.visibility, Trains: true });
  target.fitArea?.(point, radiusKm);
  return describeArea(label, point, radiusKm, target);
}

function describeArea(label: string, point: Coordinate, radius: number, target: MapTarget): string {
  const matches = target.trains
    .map((t) => ({ t, km: kilometres(point, [t.longitude, t.latitude]) }))
    .filter((row) => row.km <= radius)
    .sort((a, b) => a.km - b.km);
  const examples = matches
    .slice(0, 10)
    .map(
      ({ t, km }) =>
        "- " +
        [t.trainCode, t.line ?? t.productName, t.destinationName, km.toFixed(1) + " km"]
          .filter(Boolean)
          .join(" · "),
    );
  const note = matches.length > 10 ? " Nearest 10 shown." : "";
  return (
    "**" + matches.length + " trains** within " + label + "." + note + "\n\n" + examples.join("\n")
  );
}
