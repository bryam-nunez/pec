import type { MapTarget } from "./map-commands";
import type { MapQuery } from "@/app/interfaces/chat-map";
import { options, reportedStations } from "./network";
import { layers } from "./use-filters";
import { mapLabel } from "./map-language";

function layerHidden(target: MapTarget, key: (typeof layers)[number]): boolean {
  return target.panel?.visibility[key] === false;
}
function active(target: MapTarget): string {
  const { language } = target;
  const es = language === "es";
  const filters = (target.panel?.filters ?? []).map(
    (f) => mapLabel(f.field, language) + " · " + mapLabel(f.label ?? f.value, language),
  );

  const hidden = layers
    .filter((name) => layerHidden(target, name))
    .map((name) => mapLabel(name, language));
  if (es)
    return [
      "**Filtros activos**  " + (filters.join(", ") || "Ninguno"),
      "**Capas ocultas**  " + (hidden.join(", ") || "Ninguna"),
      "**Trenes visibles**  " + target.visible.length + " de " + target.trains.length,
    ].join("\n\n");
  return [
    "**Active filters**  " + (filters.join(", ") || "None"),
    "**Hidden layers**  " + (hidden.join(", ") || "None"),
    "**Visible trains**  " + target.visible.length + " of " + target.trains.length,
  ].join("\n\n");
}
function layerList(target: MapTarget): string {
  const es = target.language === "es";
  return layers
    .map(
      (name) =>
        mapLabel(name, target.language) +
        " · " +
        (layerHidden(target, name) ? (es ? "oculta" : "hidden") : es ? "visible" : "shown"),
    )
    .join("\n\n");
}
export function inspectMap({ inspect }: MapQuery, target: MapTarget): string {
  if (inspect === "Active") return active(target);
  if (inspect === "Layers") return layerList(target);
  const stations = target.stations.length ? target.stations : reportedStations(target.trains);
  const values =
    inspect === "Station"
      ? stations.map((s) => s.name + " (" + s.code + ")")
      : options(target.trains, inspect);
  return choices(inspect, values, target.language === "es");
}
function choices(inspect: string, values: string[], es: boolean): string {
  const lang = es ? "es" : "en";
  const label = mapLabel(inspect, lang);
  if (!values.length)
    return es
      ? "No hay opciones para " + label + "."
      : "No " + inspect.toLowerCase() + " choices are available right now.";
  const note =
    values.length > 30 ? (es ? " Se muestran las primeras 30." : " Showing the first 30.") : "";
  return (
    "**" +
    (es ? "Opciones de " + label : label + " choices") +
    "** (" +
    values.length +
    ")." +
    note +
    "\n\n" +
    values
      .slice(0, 30)
      .map((v) => mapLabel(v, lang))
      .join(", ")
  );
}
