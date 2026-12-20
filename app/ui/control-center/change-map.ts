import { nearby } from "./nearby";
import { selectPublicTrain } from "./select-public-train";
import { inspectMap } from "./inspect-map";
import { layers, type PanelState } from "./use-filters";
import { normalize, type Filter } from "./network";
import { choice, combine, views } from "./chat-filters";
import { stationChoice } from "./chat-station";
import type { MapTarget } from "./map-commands";
import type { MapChange, MapView, LocalAction } from "@/app/interfaces/chat-map";
import { mapLabel } from "./map-language";

type Plan = {
  filters: Filter[];
  station?: MapTarget["stations"][number];
  visibility: Partial<PanelState["visibility"]>;
};
function current(target: MapTarget): Filter[] {
  return target.panel?.filters ?? [];
}
function prepare(
  item: MapChange["items"][number],
  target: MapTarget,
  plan: Plan,
): string | undefined {
  const { field, value } = item;
  if (field === "Show" || field === "Hide") {
    const layer = layers.find((name) => normalize(name) === normalize(value));
    if (!layer)
      return target.language === "es"
        ? "Elige una capa del mapa."
        : "Choose a map layer from " + layers.join(", ") + ".";
    plan.visibility[layer] = field === "Show";
    return;
  }
  if (field === "Station" || field === "OpenStation") {
    const station = stationChoice(value, target.stations, target.trains, target.language);
    if (typeof station === "string") return station;
    if (field === "Station") plan.filters.push({ field, value: station.code, label: station.name });
    else plan.station = station;
    return;
  }
  const match = choice(target, field, value, current(target));
  if (typeof match === "string") return match;
  plan.filters.push(match);
}

export function changeMap(
  view: MapView,
  target: MapTarget,
  apply: (filters: Filter[]) => void,
  local?: LocalAction,
): string | void {
  const panel = target.panel;
  if (view === "reset" && panel) {
    panel.resetFilters();
    return target.language === "es"
      ? "Se han quitado todos los filtros y restaurado todas las capas."
      : "Cleared all filters and restored every map layer.";
  }
  if (typeof view === "string") {
    apply(views[view]);
    return describe(views[view], target.language);
  }
  if ("inspect" in view) return inspectMap(view, target);
  if ("place" in view) return nearby(view, target, local);
  if ("trainCode" in view) return selectPublicTrain(view.trainCode, target, local?.id);
  return configure(view, target, apply);
}
function configure(view: MapChange, target: MapTarget, apply: (filters: Filter[]) => void): string {
  const plan: Plan = { filters: [], visibility: {} };
  for (const item of view.items) {
    const problem = prepare(item, target, plan);
    if (problem)
      return (
        problem + (target.language === "es" ? " El mapa no ha cambiado." : " The map is unchanged.")
      );
  }
  return commitPlan(plan, view, target, apply);
}

function describe(filters: Filter[], language: MapTarget["language"]): string {
  if (!filters.length)
    return language === "es"
      ? "Se han quitado todos los filtros de trenes."
      : "Cleared all train filters.";
  return (
    (language === "es" ? "**Filtros activos** · " : "**Active filters** · ") +
    filters
      .map((f) => mapLabel(f.field, language) + " · " + mapLabel(f.label ?? f.value, language))
      .join(", ")
  );
}
function commitPlan(
  plan: Plan,
  view: MapChange,
  target: MapTarget,
  apply: (filters: Filter[]) => void,
): string {
  const lines: string[] = [];
  if (plan.filters.length) {
    const filters = combine(current(target), plan.filters, view.mode);
    apply(filters);
    lines.push(describe(filters, target.language));
  }
  applyExtras(plan, target);
  if (plan.station)
    lines.push(
      (target.language === "es" ? "Estación abierta · " : "Opened ") + plan.station.name + ".",
    );
  for (const [name, shown] of Object.entries(plan.visibility))
    lines.push(
      target.language === "es"
        ? mapLabel(name, target.language) + (shown ? " · visible" : " · oculta")
        : name + (shown ? " shown." : " hidden."),
    );
  return lines.join("\n\n");
}
function applyExtras(plan: Plan, target: MapTarget): void {
  const panel = target.panel;
  if (panel && Object.keys(plan.visibility).length)
    panel.setVisibility({ ...panel.visibility, ...plan.visibility });
  if (plan.station) target.open(plan.station);
}
