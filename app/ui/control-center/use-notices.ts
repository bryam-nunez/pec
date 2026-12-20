import { useLanguage } from "../language";
import { useCallback, useEffect, useState } from "react";
import { subscribe } from "./subscribe";
import { Option, Schema } from "effect";
import {
  board,
  coverage,
  type Board,
  type BoardItem,
  type Coverage,
} from "@/app/interfaces/notice-board";
import type { TrainLayer } from "./railway-map/train-interactions";
import { paintNotice } from "./railway-map/notice-overlay";

const decodeBoard = Schema.decodeUnknownOption(Schema.fromJsonString(board));
export function subscribeToNotices(set: (board: Board) => void): () => void {
  let expiry: ReturnType<typeof setTimeout> | undefined;
  function unavailable(): void {
    clearTimeout(expiry);
    set({ status: "unavailable" });
  }
  const stop = subscribe(
    "/api/notices",
    (data) => {
      clearTimeout(expiry);
      const report = decodeBoard(data);
      if (Option.isNone(report)) return unavailable();
      const value = report.value;
      if (value.status === "published") {
        const remaining = Date.parse(value.asOf) + 120000 - Date.now();
        if (!(remaining > 0)) return set({ status: "outdated" });
        expiry = setTimeout(() => set({ status: "outdated" }), remaining);
      }
      set(value);
    },
    unavailable,
  );
  return (): void => {
    clearTimeout(expiry);
    stop();
  };
}
function useBoard(enabled: boolean): Board | undefined {
  const [data, set] = useState<Board>();
  useEffect(() => (enabled ? subscribeToNotices(set) : undefined), [enabled]);
  return enabled ? data : { status: "recording" };
}
function useCoverage(item: BoardItem | undefined, layer?: TrainLayer): string {
  const { t } = useLanguage();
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
  if (!layer || !result || result.id !== id)
    return t("Locating affected stations and lines…", "Localizando estaciones y líneas afectadas…");
  if (!result.paths.length && !result.points.length)
    return t("No verified map location.", "Ubicación sin verificar.");
  return result.missing
    ? t("Some locations could not be mapped.", "No se han podido localizar algunas ubicaciones.")
    : result.paths.length
      ? t(
          "Highlighted lines show service coverage.",
          "Las líneas resaltadas muestran la cobertura del servicio.",
        )
      : t("Affected stations highlighted.", "Estaciones afectadas resaltadas.");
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
