import { useCallback, useEffect, useState } from "react";
import { Schema } from "effect";
import {
  board,
  coverage,
  type Board,
  type BoardItem,
  type Coverage,
} from "@/app/interfaces/notice-board";
import type { TrainLayer } from "./railway-map/train-interactions";
import { paintNotice } from "./railway-map/notice-overlay";

function useBoard(enabled: boolean): Board | undefined {
  const [data, set] = useState<Board>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh(): Promise<void> {
      try {
        const response = await fetch("/api/notices", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const report = Schema.decodeUnknownSync(board)(await response.json());
        if (!controller.signal.aborted) set(report);
      } catch {
        if (!controller.signal.aborted) set({ status: "unavailable" });
      }
      if (!controller.signal.aborted) timer = setTimeout(() => void refresh(), 30000);
    }
    void refresh();
    return (): void => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [enabled]);
  return enabled ? data : { status: "recording" };
}
function useCoverage(item: BoardItem | undefined, layer?: TrainLayer): string {
  const [result, set] = useState<Coverage>();
  const id = item?.id;
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    async function load(id: string): Promise<void> {
      try {
        const response = await fetch("/api/notices?id=" + encodeURIComponent(id), {
          signal: controller.signal,
        });
        const data = Schema.decodeUnknownSync(coverage)(await response.json());
        if (!controller.signal.aborted && data.id === id) set(data);
      } catch {
        if (!controller.signal.aborted) set({ id, points: [], paths: [], missing: true });
      }
    }
    void load(id);
    return (): void => controller.abort();
  }, [id]);
  useEffect(() => {
    if (layer && result && result.id === id) return paintNotice(layer.map, result);
  }, [layer, result, id]);
  if (!layer || !result || result.id !== id) return "Locating affected stations and lines…";
  if (!result.paths.length && !result.points.length) return "No verified map location.";
  return result.missing
    ? "Some locations could not be mapped."
    : result.paths.length
      ? "Highlighted lines show service coverage."
      : "Affected stations highlighted.";
}
export type Alerts = {
  data?: Board;
  open: boolean;
  item?: BoardItem;
  status: string;
  close: () => void;
  choose: (id?: string) => void;
  ask: () => void;
  attachment?: string;
  display: () => void;
};
export function useNotices(enabled: boolean, layer?: TrainLayer): Alerts {
  const data = useBoard(enabled);
  const [open, setOpen] = useState(false);
  const [selected, expand] = useState<string>();
  const [attached, attach] = useState<string>();
  const item =
    data?.status === "published" && open ? data.items.find((n) => n.id === selected) : undefined;
  const status = useCoverage(item, layer);
  const close = useCallback(() => {
    setOpen(false);
    expand(undefined);
    attach(undefined);
  }, []);
  function choose(id?: string): void {
    expand(id);
    attach(undefined);
  }
  function ask(): void {
    attach(item?.id);
    requestAnimationFrame(() => document.getElementById("question")?.focus());
  }
  return {
    data,
    open,
    item,
    status,
    close,
    choose,
    ask,
    attachment: item?.id === attached ? attached : undefined,
    display: () => setOpen(true),
  };
}
