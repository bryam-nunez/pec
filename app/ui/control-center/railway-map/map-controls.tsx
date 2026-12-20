import { type JSX, useEffect, useState } from "react";
import type { Station, StationMap } from "@/app/interfaces/stations";
import { bands } from "../network";
import type { TrainLayer } from "./train-interactions";
import { drawStations } from "./overlays";
import type { Visibility } from "../use-filters";
export type Controls = {
  visibility: Visibility;
  highlighted: string[];
  stations: Station[];
  schedule?: StationMap;
  station?: Station;
  open: (station: Station) => void;
  ready: (layer: TrainLayer) => void;
  reset: () => void;
};

export function useStations(layer: TrainLayer | undefined, controls: Controls): void {
  const { stations, station, open, ready } = controls;
  useMapFilters(layer, controls);
  useEffect(() => {
    if (layer) ready(layer);
  }, [layer, ready]);
  useEffect(() => {
    if (!layer) return;
    const { map } = layer;
    drawStations(map, stations);
    const listener = ({ point }: import("maplibre-gl").MapMouseEvent): void => {
      const first = map
        .queryRenderedFeatures(point, {
          layers: [
            "train-positions",
            "train-clusters",
            "stations",
            "station-focus",
            "station-focus-label",
            "station-labels",
          ],
        })
        .at(0);
      if (!first?.properties.code) return;
      const found = stations.find((s) => s.code === first.properties.code);
      if (found) open(found);
    };
    map.on("click", listener);
    return (): void => {
      map.off("click", listener);
    };
  }, [layer, stations, open]);
  useEffect(() => {
    if (!layer || !station?.point) return;
    const [longitude, latitude] = station.point;
    layer.centerStation(longitude, latitude);
  }, [layer, station]);
}

function useMapFilters(
  layer: TrainLayer | undefined,
  { visibility, highlighted, station }: Controls,
): void {
  useEffect(() => {
    if (!layer) return;
    const codes = station ? [...highlighted, station.code] : highlighted;
    const match: import("maplibre-gl").FilterSpecification = [
      "in",
      ["get", "code"],
      ["literal", codes],
    ];
    layer.map.setFilter("station-focus", match);
    layer.map.setFilter("station-focus-label", match);
    layer.map.setFilter("station-labels", ["!", match]);
  }, [layer, highlighted, station]);
  useEffect(() => {
    if (!layer) return;
    function show(ids: string[], enabled: boolean): void {
      for (const id of ids)
        layer?.map.setLayoutProperty(id, "visibility", enabled ? "visible" : "none");
    }
    show(
      ["train-selection", "train-positions", "train-clusters", "train-counts"],
      visibility.Trains,
    );
    show(["rail-overview", "rail-tracks"], visibility["Railway lines"]);
    show(["stations", "station-focus"], visibility.Stations);
    show(["station-labels", "station-focus-label"], visibility["Station names"]);
  }, [layer, visibility]);
}

export function Legend(): JSX.Element {
  return (
    <details className="legend absolute right-[10px] bottom-[69px] z-2 rounded bg-white text-xs text-black shadow">
      <summary
        className="grid size-[29px] cursor-pointer place-items-center"
        aria-label="Delay legend"
        title="Delay legend"
      >
        <span className="size-4 rounded-full border-4 border-teal-700 border-r-orange-400 border-b-red-600" />
      </summary>
      <div className="absolute right-9 bottom-0 w-44 rounded-lg bg-white p-3 shadow-lg">
        <strong>Delay · minutes</strong>
        {bands.map(([label, color]) => (
          <div key={label} className="mt-1 flex items-center gap-2">
            <span className="size-3 rounded-full" style={{ background: color }} />
            {label}
          </div>
        ))}
        <p className="mt-2 border-t pt-2">
          ➤ Recent movement or estimated direction along the journey
        </p>
        <p>◆ Direction unknown</p>
        <p>◯ Station · zoom in</p>
        <p className="mt-1">Each arc shows the share of trains in that range.</p>
      </div>
    </details>
  );
}

export function Sheet({
  children,
  area,
}: {
  children: React.ReactNode;
  area: React.RefObject<HTMLDivElement | null>;
}): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [start, setStart] = useState(0);
  useEffect(() => {
    const node = area.current;
    node?.classList.toggle("expanded", expanded);
    return (): void => node?.classList.remove("expanded");
  }, [expanded, area]);
  return (
    <>
      <button
        aria-label="Resize details"
        aria-expanded={expanded}
        className="pointer-events-auto mx-auto grid h-6 w-20 shrink-0 touch-none place-items-center rounded-t-xl bg-background @min-[660px]:hidden"
        onPointerDown={(e) => {
          setStart(e.clientY);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (Math.abs(start - e.clientY) > 8) setExpanded(e.clientY < start);
        }}
        onClick={(e) => {
          if (!e.detail || Math.abs(start - e.clientY) <= 8) setExpanded(!expanded);
        }}
      >
        <span className="h-1 w-10 rounded-full bg-muted-foreground" />
      </button>
      {children}
    </>
  );
}
