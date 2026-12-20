import { useState, useCallback, useEffect, useMemo } from "react";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
import type { Station } from "@/app/interfaces/stations";
import type { TrainLayer } from "./railway-map/train-interactions";
import { useLocalData } from "./station-panel";
import { type Filter, filtered, type Result } from "./network";

const madrid = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Madrid",
  dateStyle: "short",
  timeStyle: "short",
});
const empty: Station[] = [];
type Explorer = {
  active?: TrainPosition;
  station?: Station;
  stations: Station[];
  date: string;
  clock: string;
  visible: FleetSnapshot | null;
  filters: Filter[];
  apply: (items: Filter[]) => void;
  open: (s: Station) => void;
  choose: (item: Result) => void;
  select: (id: string | null) => void;
  ready: (layer: TrainLayer) => void;
  reset: () => void;
  version: number;
  assistant: boolean;
  show: (open: boolean) => void;
};

function modified(e: KeyboardEvent): boolean {
  return e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented;
}

function useKeys(layer: TrainLayer | undefined, reset: () => void, escape: () => void): void {
  useEffect(() => {
    function handle(e: KeyboardEvent): void {
      if (modified(e)) return;
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("input,textarea,select,[contenteditable=true]")
      )
        return;
      if (
        e.target instanceof HTMLElement &&
        e.target.matches(".maplibregl-canvas") &&
        ["+", "-", "="].includes(e.key)
      )
        return;
      const actions: Record<string, () => void> = {
        "/": () => document.getElementById("find")?.focus(),
        f: () => document.getElementById("filters")?.click(),
        home: reset,
        "+": () => layer?.map.zoomIn(),
        "=": () => layer?.map.zoomIn(),
        "-": () => layer?.map.zoomOut(),
        escape,
      };
      const key = e.key.toLowerCase();
      if (!Object.hasOwn(actions, key)) return;
      actions[key]();
      e.preventDefault();
    }
    document.addEventListener("keydown", handle);
    return (): void => document.removeEventListener("keydown", handle);
  }, [layer, reset, escape]);
}

function useSelection(
  fleet: FleetSnapshot | null,
): Pick<Explorer, "active" | "station" | "open" | "select"> {
  const [id, setId] = useState<string | null>(null);
  const [station, setStation] = useState<Station>();
  const active = fleet?.trains.find((t) => t.id === id);
  if (id && !active) setId(null);
  const select = useCallback((value: string | null) => {
    setStation(undefined);
    setId(value);
  }, []);
  const open = useCallback((s: Station) => {
    setId(null);
    setStation(s);
  }, []);
  return { active, station, open, select };
}

export function useExplorer(fleet: FleetSnapshot | null): Explorer {
  const [layer, ready] = useState<TrainLayer>();
  const [filters, setFilters] = useState<Filter[]>([]);
  const [assistant, show] = useState(false);
  const [version, bump] = useState(0);
  const [date, clock] = madrid.format(fleet ? Date.parse(fleet.updatedAt) : Date.now()).split(" ");
  const stations = useLocalData<Station>(date) ?? empty;
  const visible = useMemo(
    () => fleet && { ...fleet, trains: filtered(fleet.trains, filters) },
    [fleet, filters],
  );
  const selection = useSelection(visible);
  function apply(items: Filter[]): void {
    setFilters(items);
    layer?.dismiss();
  }
  function reset(): void {
    apply([]);
    selection.select(null);
    show(false);
    bump((n) => n + 1);
    layer?.reset();
    document.querySelectorAll("details.legend").forEach((d) => d.removeAttribute("open"));
  }
  const choose = chooser(selection, visible, apply, layer);
  useKeys(layer, reset, () => {
    if (assistant) return show(false);
    const legend = document.querySelector("details.legend[open]");
    if (legend) return legend.removeAttribute("open");
    bump((n) => n + 1);
    layer?.dismiss();
    selection.select(null);
  });
  return {
    ...selection,
    stations,
    date,
    clock,
    visible,
    filters,
    apply,
    choose,
    ready,
    reset,
    version,
    assistant,
    show,
  };
}

function chooser(
  selection: ReturnType<typeof useSelection>,
  visible: FleetSnapshot | null,
  apply: Explorer["apply"],
  layer?: TrainLayer,
): Explorer["choose"] {
  return (item) => {
    if ("station" in item) return selection.open(item.station);
    if ("filter" in item) return apply([item.filter]);
    if (!visible?.trains.some((t) => t.id === item.train.id)) apply([]);
    if (layer) layer.select(item.train.id, item.train);
    else selection.select(item.train.id);
  };
}
