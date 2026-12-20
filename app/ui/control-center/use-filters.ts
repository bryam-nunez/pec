import { useState, useEffect, useMemo } from "react";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { type Call, liveService } from "@/app/interfaces/stations";
import { delayCounts, filtered, type Filter, type Trains } from "./network";
import type { TrainLayer } from "./railway-map/train-interactions";

const defaults = { Trains: true, Stations: true, "Railway lines": true, "Station names": true };
export const layers = ["Trains", "Stations", "Railway lines", "Station names"] as const;
export type Visibility = Record<(typeof layers)[number], boolean>;
export type PanelState = {
  menu: boolean;
  setMenu: (open: boolean) => void;
  filters: Filter[];
  apply: (items: Filter[]) => void;
  visibility: Visibility;
  setVisibility: (value: Visibility) => void;
  resetFilters: () => void;
  status: string;
};
type Board = { date: string; key: string; calls: Call[]; missing: boolean };
function useBoards(date: string, codes: string[]): Board | undefined {
  const [board, setBoard] = useState<Board>();
  const key = new URLSearchParams(codes.map((code) => ["code", code])).toString();
  useEffect(() => {
    const selected = new URLSearchParams(key).getAll("code");
    if (!selected.length) return;
    const controller = new AbortController();
    async function load(code: string): Promise<Call[] | null> {
      const response = await fetch("/api/stations?" + new URLSearchParams({ date, code }), {
        signal: controller.signal,
      });
      const data: unknown = response.ok ? await response.json() : null;
      return Array.isArray(data) ? data : null;
    }
    void Promise.all(selected.map((code) => load(code).catch(() => null))).then((results) => {
      if (!controller.signal.aborted)
        setBoard({
          date,
          key,
          calls: results.flatMap((r) => r ?? []),
          missing: results.includes(null),
        });
    });
    return (): void => controller.abort();
  }, [key, date]);
  return board?.key === key && board.date === date ? board : undefined;
}

function scheduledIds(calls: Call[], trains: Trains, date: string): Set<string> {
  const ids = new Set<string>();
  for (const call of calls) {
    const train = liveService(call, trains, date);
    if (train) ids.add(train.id);
  }
  return ids;
}

const endpoints = new Set(["Origin", "Destination"]);
function highlights(filters: Filter[], trains: Trains): string[] {
  const codes = new Set<string>();
  for (const { field, value } of filters) {
    if (field === "Station") {
      codes.add(value);
      continue;
    }
    if (!endpoints.has(field)) continue;
    for (const train of trains) {
      const code = field === "Origin" ? train.originCode : train.destinationCode;
      const name = field === "Origin" ? train.originName : train.destinationName;
      if (code && (name || code) === value) codes.add(code);
    }
  }
  return [...codes];
}

type FilterState = PanelState & {
  visible: FleetSnapshot | null;
  highlighted: string[];
  delayTotals: number[] | null;
};

export function useFilters(
  fleet: FleetSnapshot | null,
  date: string,
  layer?: TrainLayer,
): FilterState {
  const [menu, setMenu] = useState(false);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [visibility, setVisibility] = useState(defaults);
  const codes = filters.filter((f) => f.field === "Station").map((f) => f.value);
  const board = useBoards(date, codes);
  const scheduled = useMemo(
    () => scheduledIds(board?.calls ?? [], fleet?.trains ?? [], date),
    [board, fleet, date],
  );
  const visible = useMemo(() => {
    if (!fleet) return null;
    return { ...fleet, trains: filtered(fleet.trains, filters, scheduled) };
  }, [fleet, filters, scheduled]);
  const highlighted = useMemo(() => highlights(filters, fleet?.trains ?? []), [filters, fleet]);
  function apply(items: Filter[]): void {
    setFilters(items);
    layer?.dismiss();
  }
  function resetFilters(): void {
    apply([]);
    setVisibility(defaults);
  }
  const status = !codes.length
    ? ""
    : !board
      ? "Checking local timetables…"
      : board.missing
        ? "Some timetables unavailable. Using live stops where needed."
        : "";
  return {
    menu,
    setMenu,
    filters,
    apply,
    visible,
    highlighted,
    delayTotals: fleet ? delayCounts(fleet.trains, filters, scheduled) : null,
    visibility,
    setVisibility,
    resetFilters,
    status,
  };
}
