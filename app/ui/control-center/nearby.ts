import type { MapView } from "@/app/interfaces/chat-map";
import type { Station } from "@/app/interfaces/stations";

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

type LocationQuery = Extract<MapView, { place: string }>;
type Row = { train: MapTarget["trains"][number]; km: number };

function describe({ train, km }: Row): string {
  return (
    "- " +
    [train.trainCode, train.line ?? train.productName, train.destinationName, km.toFixed(1) + " km"]
      .filter(Boolean)
      .join(" · ")
  );
}

function ranking(
  rows: Row[],
  station: string,
  query: Extract<LocationQuery, { order: string }>,
): string {
  if (!rows.length) return "There are no reported trains to compare.";
  const ranked = query.order === "furthest" ? rows.reverse() : rows;
  const results = ranked.slice(0, query.count);
  return (
    "**" +
    (query.order === "furthest" ? "Furthest" : "Nearest") +
    " " +
    (results.length === 1 ? "train" : "trains") +
    "** by straight-line distance from " +
    station +
    " across all " +
    rows.length +
    " reported trains.\n\n" +
    results.map(describe).join("\n")
  );
}

export function nearby(query: LocationQuery, target: MapTarget): string {
  if (target.available === false) return "Fleet positions are unavailable. The map is unchanged.";
  const station = center(query.place, target);
  if (typeof station === "string") return station;
  const point = station.point;
  if (!point) return "No local coordinates are available for " + station.name + ".";
  const rows = target.trains
    .map((train) => ({ train, km: kilometres(point, [train.longitude, train.latitude]) }))
    .sort((a, b) => a.km - b.km);
  if ("order" in query) return ranking(rows, station.name, query);
  const { radiusKm } = query;
  const label = radiusKm + " km around " + station.name;
  const filter: Filter = { field: "Nearby", value: label, area: { point, radiusKm } };
  target.apply([filter]);
  if (target.panel && !target.panel.visibility.Trains)
    target.panel.setVisibility({ ...target.panel.visibility, Trains: true });
  target.fitArea?.(point, radiusKm);
  const matches = rows.filter((row) => row.km <= radiusKm);
  const note = matches.length > 10 ? " Nearest 10 shown." : "";
  return (
    "**" +
    matches.length +
    (matches.length === 1 ? " train" : " trains") +
    "** within " +
    label +
    "." +
    note +
    "\n\n" +
    matches.slice(0, 10).map(describe).join("\n")
  );
}
