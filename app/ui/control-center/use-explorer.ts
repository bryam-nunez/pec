import { useLanguage } from "../language";
import { useNotices, type Alerts } from "./use-notices";
import { useState, useCallback, useEffect } from "react";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
import type { Station, StationMap } from "@/app/interfaces/stations";
import type { TrainLayer } from "./railway-map/train-interactions";
import { useLocalData } from "./station-panel";
import { useFilters } from "./use-filters";
import { type MapControls, mapControls } from "./map-commands";

const madrid = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Madrid",
  dateStyle: "short",
  timeStyle: "short",
});
const empty: Station[] = [];
type Explorer = ReturnType<typeof useFilters> &
  MapControls & {
    monitoring: boolean;
    monitor: (open: boolean) => void;
    alerts: Alerts;
    toggleAlerts: () => void;
    active?: TrainPosition;
    station?: Station;
    stations: Station[];
    schedule?: StationMap;
    date: string;
    clock: string;
    open: (s: Station) => void;
    select: (id: string | null) => void;
    ready: (layer: TrainLayer) => void;
    assistant: boolean;
    show: (open: boolean) => void;
  };

function skipShortcut(e: KeyboardEvent): boolean {
  if (document.getElementById("monitoring-view") && e.key !== "Escape") return true;
  return e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented;
}

function useKeys(layer: TrainLayer | undefined, reset: () => void, escape: () => void): void {
  useEffect(() => {
    function handle(e: KeyboardEvent): void {
      // A modal owns its keyboard shortcuts, including the native Escape action.
      if (skipShortcut(e) || document.querySelector("dialog:modal")) return;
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
        "/": () => {
          if (!document.getElementById("filter-panel")) document.getElementById("filters")?.click();
          requestAnimationFrame(() => {
            const field = document.getElementById("find-stop");
            if (field) field.focus();
            else document.getElementById("train-stops")?.click();
          });
        },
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
  close: () => void,
): Pick<Explorer, "active" | "station" | "open" | "select"> {
  const [id, setId] = useState<string | null>(null);
  const [station, setStation] = useState<Station>();
  const active = fleet?.trains.find((t) => t.id === id);
  if (id && !active) setId(null);
  const select = useCallback(
    (value: string | null) => {
      close();
      setStation(undefined);
      setId(value);
      if (value) setMenu(false);
    },
    [setMenu, close],
  );
  const open = useCallback(
    (s: Station) => {
      close();
      setId(null);
      setStation(s);
      setMenu(false);
    },
    [setMenu, close],
  );
  return { active, station, open, select };
}

export function useExplorer(fleet: FleetSnapshot | null, live: boolean): Explorer {
  const [layer, ready] = useState<TrainLayer>();
  const [monitoring, monitor] = useState(false);
  const [assistant, show] = useState(false);
  const [date, clock] = madrid.format(fleet ? Date.parse(fleet.updatedAt) : Date.now()).split(" ");
  const schedule = useLocalData(date) ?? undefined;
  const panel = useFilters(fleet, date, layer);
  const alerts = useNotices(live, layer);
  const selection = useSelection(panel.visible, panel.setMenu, alerts.close);
  const toggleAlerts = (): void => toggleNotices(alerts, panel.setMenu, selection.select);
  function reset(): void {
    panel.resetFilters();
    panel.setMenu(false);
    selection.select(null);
    show(false);
    layer?.reset();
  }
  const stations = schedule?.stations ?? empty;
  const controls = mapControls({
    language: useLanguage().language,
    panel,
    available: !!fleet,
    trains: fleet?.trains ?? [],
    visible: panel.visible?.trains ?? [],
    stations,
    reset,
    apply: panel.apply,
    focus: layer?.centerStation,
    fitArea: (point, km) => fitArea(layer, point, km),
    open: selection.open,
    select: (train) => (layer ? layer.select(train.id, train) : selection.select(train.id)),
  });
  useKeys(layer, controls.reset, () => {
    if (monitoring) return backToMap(monitor);
    if (panel.menu) return panel.setMenu(false);
    if (assistant) return show(false);
    if (alerts.open) return alerts.close();
    layer?.dismiss();
    selection.select(null);
  });
  const data = { monitoring, monitor, schedule, stations, date, clock, alerts, toggleAlerts };
  return { ...selection, ...data, ...panel, ...controls, ready, assistant, show };
}

function fitArea(
  layer: TrainLayer | undefined,
  [lon, lat]: readonly [number, number],
  km: number,
): void {
  const dy = km / 111;
  const dx = dy / Math.cos((lat * Math.PI) / 180);
  layer?.map.fitBounds(
    [
      [lon - dx, lat - dy],
      [lon + dx, lat + dy],
    ],
    { padding: 42, maxZoom: 13 },
  );
}

function toggleNotices(
  alerts: Alerts,
  setMenu: Explorer["setMenu"],
  select: Explorer["select"],
): void {
  if (alerts.open) return alerts.close();
  setMenu(false);
  select(null);
  alerts.display();
}

function backToMap(monitor: (open: boolean) => void): void {
  monitor(false);
  document.getElementById("monitor-toggle")?.focus();
}
