import { useState, useCallback, useEffect } from "react";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
import type { Station, StationMap } from "@/app/interfaces/stations";
import type { TrainLayer } from "./railway-map/train-interactions";
import { useLocalData } from "./station-panel";
import { useFilters } from "./use-filters";
import { type Result } from "./network";

const madrid = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Madrid",
  dateStyle: "short",
  timeStyle: "short",
});
const empty: Station[] = [];
type Explorer = ReturnType<typeof useFilters> & {
  active?: TrainPosition;
  station?: Station;
  stations: Station[];
  schedule?: StationMap;
  date: string;
  clock: string;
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
  setMenu: Explorer["setMenu"],
): Pick<Explorer, "active" | "station" | "open" | "select"> {
  const [id, setId] = useState<string | null>(null);
  const [station, setStation] = useState<Station>();
  const active = fleet?.trains.find((t) => t.id === id);
  if (id && !active) setId(null);
  const select = useCallback(
    (value: string | null) => {
      setStation(undefined);
      setId(value);
      if (value) setMenu(false);
    },
    [setMenu],
  );
  const open = useCallback(
    (s: Station) => {
      setId(null);
      setStation(s);
      setMenu(false);
    },
    [setMenu],
  );
  return { active, station, open, select };
}

export function useExplorer(fleet: FleetSnapshot | null): Explorer {
  const [layer, ready] = useState<TrainLayer>();
  const [assistant, show] = useState(false);
  const [version, bump] = useState(0);
  const [date, clock] = madrid.format(fleet ? Date.parse(fleet.updatedAt) : Date.now()).split(" ");
  const schedule = useLocalData(date) ?? undefined;
  const panel = useFilters(fleet, date, layer);
  const selection = useSelection(panel.visible, panel.setMenu);
  function reset(): void {
    panel.resetFilters();
    panel.setMenu(false);
    selection.select(null);
    show(false);
    bump((n) => n + 1);
    layer?.reset();
    document.querySelectorAll("details.legend").forEach((d) => d.removeAttribute("open"));
  }
  const choose = chooser(selection, panel.visible, panel.apply, layer);
  useKeys(layer, reset, () => {
    if (panel.menu) return panel.setMenu(false);
    if (assistant) return show(false);
    const legend = document.querySelector("details.legend[open]");
    if (legend) return legend.removeAttribute("open");
    bump((n) => n + 1);
    layer?.dismiss();
    selection.select(null);
  });
  return {
    ...selection,
    schedule,
    stations: schedule?.stations ?? empty,
    date,
    clock,
    ...panel,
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
