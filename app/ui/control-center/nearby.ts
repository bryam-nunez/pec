import { mapLabel } from "./map-language";
import { centralStations } from "@/app/interfaces/railway-directory";
import type { MapView, LocalAction } from "@/app/interfaces/chat-map";
import type { Station } from "@/app/interfaces/stations";

import type { MapTarget } from "./map-commands";
import { normalize, runningLate, type Filter } from "./network";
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
    return {
      code: key,
      name:
        target.language === "es" ? "Centro de estaciones de " + place : place + " station center",
      point: [mean(0), mean(1)],
    };
  }
  return stationChoice(place, target.stations, target.trains, target.language);
}

type LocationQuery = Extract<MapView, { place: string }>;
type Row = { train: MapTarget["trains"][number]; km: number };

function display(heading: string, rows: Row[], local?: LocalAction): string {
  const items = rows.map(({ train, km }) => ({
    text: train.trainCode,
    view: { trainCode: train.trainCode },
    id: train.id,
    detail: [train.line ?? train.productName, train.destinationName, km.toFixed(1) + " km"]
      .filter(Boolean)
      .join(" · "),
  }));
  if (items.length) local?.list?.({ heading, items });
  return heading + "\n\n" + items.map((item) => "- " + item.text + " · " + item.detail).join("\n");
}

function choices(
  query: LocationQuery,
  stations: Station[],
  es: boolean,
  local?: LocalAction,
): string {
  const heading = es
    ? "¿Desde qué estación de Madrid quieres medir la distancia?"
    : "Which Madrid station should I measure from?";
  const items = stations.map(({ name, code }) => ({ text: name, view: { ...query, place: code } }));
  local?.list?.({ heading, items });
  return heading + "\n\n" + items.map((item) => "- " + item.text).join("\n");
}

function ranking(
  rows: Row[],
  { station, es }: { station: string; es: boolean },
  query: Extract<LocationQuery, { order: string }>,
  local?: LocalAction,
): string {
  if (!rows.length)
    return es ? "No hay trenes para comparar." : "There are no reported trains to compare.";
  const ranked = query.order === "furthest" ? rows.reverse() : rows;
  const results = ranked.slice(0, query.count);
  if (es) {
    const label = query.order === "furthest" ? "Mayor distancia" : "Menor distancia";
    return display(
      label + " en línea recta desde " + station + " · " + rows.length + " trenes registrados.",
      results,
      local,
    );
  }
  const kind = query.order === "furthest" ? "Furthest" : "Nearest";
  const noun = results.length === 1 ? "train" : "trains";
  return display(
    kind +
      " " +
      noun +
      " by straight-line distance from " +
      station +
      " across all " +
      rows.length +
      " reported trains.",
    results,
    local,
  );
}

export function nearby(query: LocationQuery, target: MapTarget, local?: LocalAction): string {
  const es = target.language === "es";
  if (target.available === false)
    return es
      ? "No hay posiciones disponibles. El mapa no ha cambiado."
      : "Fleet positions are unavailable. The map is unchanged.";
  const candidates = centralStations(query.place, target.stations);
  if (candidates.length) return choices(query, candidates, es, local);
  const station = center(query.place, target);
  if (typeof station === "string") return station;
  const point = station.point;
  if (!point)
    return es
      ? "No hay coordenadas locales para " + station.name + "."
      : "No local coordinates are available for " + station.name + ".";
  const rows = target.trains
    .map((train) => ({ train, km: kilometres(point, [train.longitude, train.latitude]) }))
    .sort((a, b) => a.km - b.km);
  if ("order" in query) return ranking(rows, { station: station.name, es }, query, local);
  return applyArea(target, { point, station, rows, query }, local);
}
function applyArea(
  target: MapTarget,
  {
    point,
    station,
    rows,
    query,
  }: {
    point: NonNullable<Station["point"]>;
    station: Station;
    rows: Row[];
    query: Extract<LocationQuery, { radiusKm: number }>;
  },
  local?: LocalAction,
): string {
  const es = target.language === "es";
  const { radiusKm, lateOnly = false } = query;
  const label = radiusKm + " km around " + station.name;
  const filter: Filter = { field: "Nearby", value: label, area: { point, radiusKm } };
  target.apply(lateOnly ? [filter, runningLate] : [filter]);
  if (target.panel && !target.panel.visibility.Trains)
    target.panel.setVisibility({ ...target.panel.visibility, Trains: true });
  target.fitArea?.(point, radiusKm);
  const matches = rows.filter(
    (row) => row.km <= radiusKm && (!lateOnly || (row.train.delayMinutes ?? 0) > 0),
  );
  return nearbyList(matches, label, { es, lateOnly }, local);
}
function nearbyList(
  matches: Row[],
  label: string,
  { es, lateOnly }: { es: boolean; lateOnly: boolean },
  local?: LocalAction,
): string {
  if (es) {
    const count = matches.length === 1 ? "1 tren" : matches.length + " trenes";
    const note = matches.length > 10 ? " Se muestran los 10 más cercanos." : "";
    return display(
      count +
        (lateOnly ? " con retraso" : "") +
        " en un radio de " +
        mapLabel(label, "es") +
        "." +
        note,
      matches.slice(0, 10),
      local,
    );
  }
  const note = matches.length > 10 ? " Nearest 10 shown." : "";
  return display(
    matches.length +
      (lateOnly ? " late" : "") +
      (matches.length === 1 ? " train" : " trains") +
      " within " +
      label +
      "." +
      note,
    matches.slice(0, 10),
    local,
  );
}
