import { useLanguage } from "../../language";
import { type JSX, useEffect, useState } from "react";
import type { Station, StationMap } from "@/app/interfaces/stations";
import { bands, band, toggle } from "../network";
import type { TrainLayer } from "./train-interactions";
import type { useItinerary } from "../use-journey";
import { drawStations } from "./overlays";
import type { PanelState, Visibility } from "../use-filters";
export type Controls = Pick<PanelState, "apply" | "filters"> & {
  delayTotals: number[] | null;
  visibility: Visibility;
  highlighted: string[];
  itinerary: ReturnType<typeof useItinerary>;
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
            "route-stops",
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
  { visibility, highlighted, station, itinerary }: Controls,
): void {
  useEffect(() => {
    if (!layer) return;
    const codes =
      typeof itinerary === "string"
        ? []
        : (itinerary.detail?.stops.map((s) => s.stationCode) ?? []);
    layer.map.setFilter("route-stops", ["in", ["get", "code"], ["literal", codes]]);
  }, [layer, itinerary]);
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
    show(["stations", "station-focus", "route-stops"], visibility.Stations);
    show(["station-labels", "station-focus-label"], visibility["Station names"]);
  }, [layer, visibility]);
}

export function Sheet({
  children,
  area,
}: {
  children: React.ReactNode;
  area: React.RefObject<HTMLDivElement | null>;
}): JSX.Element {
  const { t } = useLanguage();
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
        aria-label={t("Resize details", "Ajustar tamaño de los detalles")}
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

type Translate = ReturnType<typeof useLanguage>["t"];
function delayDescription(t: Translate, label: string, count?: number): string {
  const range =
    label === "Unknown"
      ? t("Unknown delay", "Retraso desconocido")
      : label.endsWith("min")
        ? t(label + " late", label.replace("Over", "Más de") + " de retraso")
        : t(label, "En hora o con adelanto");
  const total =
    count === undefined
      ? t("Waiting for trains", "Esperando trenes")
      : count + (count === 1 ? t(" train", " tren") : t(" trains", " trenes"));
  return range + " · " + total;
}

function delayIndicator(t: Translate, minutes: number | null): string {
  if (minutes === null) return t("Delay unknown", "Retraso desconocido");
  if (minutes === 0) return t("On time", "En hora");
  return (minutes > 0 ? "+" : "−") + Math.abs(minutes) + " min";
}

type LegendProps = { controls: Controls; previewDelay?: number | null };
export function Legend({ controls, previewDelay }: LegendProps): JSX.Element {
  const { t } = useLanguage();
  const { filters, apply, delayTotals } = controls;
  const preview = previewDelay === undefined ? undefined : band(previewDelay);
  const [hover, setHover] = useState<number>();
  const [focus, setFocus] = useState<number>();
  const hint = hover ?? (preview === undefined ? focus : undefined);
  return (
    <div
      role="group"
      aria-label={t("Filter trains by delay", "Filtrar trenes por retraso")}
      className="delay-strip absolute z-2 flex"
    >
      {bands.map(([label, color], index) => (
        <button
          key={label}
          type="button"
          className="delay-band flex h-7 flex-1 cursor-pointer items-end"
          aria-label={delayDescription(t, label, delayTotals?.[index])}
          aria-pressed={filters.some((f) => f.field === "Delay" && f.value === label)}
          data-preview={preview === index || undefined}
          onPointerEnter={() => setHover(index)}
          onPointerLeave={() => setHover(undefined)}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) setFocus(index);
          }}
          onBlur={() => setFocus(undefined)}
          onClick={() => apply(toggle(filters, { field: "Delay", value: label }))}
        >
          <span className="relative h-1.5 w-full" style={{ backgroundColor: color }}>
            {preview === index && previewDelay !== undefined && hint === undefined && (
              <strong className="delay-indicator" aria-hidden="true">
                {delayIndicator(t, previewDelay)}
              </strong>
            )}
          </span>
        </button>
      ))}
      {hint !== undefined && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full left-2 rounded-md bg-background px-3 py-2 text-xs font-medium shadow-md"
        >
          {delayDescription(t, bands[hint][0], delayTotals?.[hint])}
        </span>
      )}
    </div>
  );
}
