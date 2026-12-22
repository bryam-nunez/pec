"use client";
import { useLanguage } from "../../language";
import { type Controls, Legend, Sheet, useStations } from "./map-controls";

import "maplibre-gl/dist/maplibre-gl.css";

import {
  type JSX,
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import type { RailPath } from "@/app/interfaces/rail-path";
import { TrainChoices } from "./cluster-choices";
import type { ClusterChoices, TrainSelection } from "../train-selection";
import { createHeadingTracker } from "./train-heading";
import type { TrainLayer } from "./train-interactions";

type ThemedLayer = TrainLayer & { setTheme: (dark: boolean) => void };

type MapProps = {
  dark: boolean;
  controls: Controls;
  toolbar: ReactNode;
  children?: ReactNode;
  path?: RailPath | null;
  fleet: FleetSnapshot | null;
  selection: TrainSelection;
  onSelect: (selection: TrainSelection) => void;
};

type RailwayMapState = {
  container: RefObject<HTMLDivElement | null>;
  cardArea: RefObject<HTMLDivElement | null>;
  status: "loading" | "ready" | "error";
  missingOverview: boolean;
  layer?: ThemedLayer;
};

type MapSetup = {
  onSelect: MapProps["onSelect"];
  offer: (choices?: ClusterChoices) => void;
  highlightDelay: (minutes?: number | null) => void;
};

function useRailwayMap(setup: MapSetup): RailwayMapState {
  const cardArea = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<{ setup: MapSetup; layer: ThemedLayer }>();
  const [status, setStatus] = useState<RailwayMapState["status"]>("loading");
  const [missingOverview, setMissingOverview] = useState(false);

  useEffect(() => {
    let disposed = false;
    let map: import("maplibre-gl").Map | undefined;

    function unavailable(): void {
      if (!disposed) setStatus("error");
    }

    async function start(): Promise<void> {
      const [{ createMap, setMapTheme }, { createTrainLayer }] = await Promise.all([
        import("./create-map"),
        import("./train-interactions"),
      ]);
      if (disposed || !container.current) return;
      map = createMap(container.current);
      map.on("error", (event) => {
        if ("sourceId" in event && event.sourceId === "railways") setMissingOverview(true);
        else unavailable();
      });
      map.on("load", ({ target }) => {
        if (disposed || !cardArea.current) return;
        const source = target.getSource<import("maplibre-gl").GeoJSONSource>("trains");
        if (!source) return unavailable();
        const trains = createTrainLayer(source, setup.onSelect, setup, cardArea.current);
        setLoaded({ setup, layer: { ...trains, setTheme: (dark) => setMapTheme(target, dark) } });
        setStatus((current) => (current === "loading" ? "ready" : current));
      });
    }

    start().catch(unavailable);
    return (): void => {
      disposed = true;
      map?.remove();
    };
  }, [setup]);

  // Fast Refresh keeps state but restarts effects. Only expose the layer owned by this setup.
  const layer = loaded?.setup === setup ? loaded.layer : undefined;
  return { container, cardArea, status, missingOverview, layer };
}

function HomeButton({ reset }: { reset: () => void }): JSX.Element {
  const { t } = useLanguage();
  return (
    <div className="maplibregl-ctrl maplibregl-ctrl-group map-home absolute">
      <button
        type="button"
        aria-label={t("Reset map to Spain overview", "Volver a la vista general de España")}
        title={t("Reset map to Spain overview", "Volver a la vista general de España")}
        onClick={reset}
      >
        <svg
          aria-hidden="true"
          className="mx-auto"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#333"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d="M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10" />
        </svg>
      </button>
    </div>
  );
}

export function RailwayMap(props: MapProps): JSX.Element {
  const [choices, setChoices] = useState<ClusterChoices>();
  const [previewDelay, highlightDelay] = useState<number | null>();
  const setup = useMemo(
    () => ({ onSelect: props.onSelect, offer: setChoices, highlightDelay }),
    [props.onSelect],
  );
  const { container, cardArea, status, missingOverview, layer } = useRailwayMap(setup);
  useEffect(() => layer?.setTheme(props.dark), [layer, props.dark]);
  useStations(layer, props.controls);
  const label = useMapLabels(layer);
  const { fleet, selection, path } = props;
  // The map and the first fleet message can arrive in either order.
  const [track] = useState(createHeadingTracker);
  const { stations, schedule } = props.controls;
  useEffect(
    () => layer?.update(fleet, selection, track(fleet?.trains ?? [], stations, schedule)),
    [layer, fleet, selection, track, stations, schedule],
  );
  useEffect(() => layer?.highlight(path), [layer, path]);

  return (
    <main aria-label={label} className="@container relative min-w-0 bg-muted">
      <div ref={container} className="map-surface absolute!" />
      {props.toolbar}
      {/* Measure the available card space even before a train is selected. */}
      <div
        ref={cardArea}
        className="card-area pointer-events-none absolute inset-x-2 bottom-[68px] z-1 flex h-[48%] flex-col justify-end @min-[660px]:inset-x-auto @min-[660px]:top-16 @min-[660px]:left-4 @min-[660px]:h-auto @min-[660px]:w-[320px] @min-[660px]:justify-start"
      >
        {props.children && <Sheet area={cardArea}>{props.children}</Sheet>}
      </div>
      {status === "ready" && layer && (
        <>
          <Legend controls={props.controls} previewDelay={previewDelay} />
          <HomeButton reset={props.controls.reset} />
        </>
      )}
      {fleet && choices && layer && (
        <TrainChoices
          choices={choices}
          fleet={props.fleet}
          onSelect={layer.select}
          dismiss={layer.dismiss}
        />
      )}
      <MapStatus status={status} missingOverview={missingOverview} />
    </main>
  );
}

function MapStatus({
  status,
  missingOverview,
}: Pick<RailwayMapState, "status" | "missingOverview">): JSX.Element {
  const { t } = useLanguage();
  return (
    <>
      {missingOverview && status === "ready" && (
        <p
          role="status"
          className="pointer-events-none absolute top-3 left-16 rounded bg-background px-3 py-2 text-xs"
        >
          {t("Railway overview unavailable", "Vista general de la red no disponible")}
        </p>
      )}
      {status !== "ready" && (
        <p
          role="status"
          className="absolute inset-0 grid place-items-center bg-muted p-6 text-center text-sm text-muted-foreground"
        >
          {status === "loading"
            ? t("Loading map…", "Cargando mapa…")
            : t(
                "Map unavailable. Check the local archive and WebGL support.",
                "Mapa no disponible. Comprueba el archivo local y la compatibilidad con WebGL.",
              )}
        </p>
      )}
    </>
  );
}

// MapLibre creates these DOM nodes once. Keep the existing map and camera when switching languages.
function useMapLabels(layer?: TrainLayer): string {
  const { t } = useLanguage();
  useEffect(() => {
    if (!layer) return;
    const container = layer.map.getContainer();
    layer.map.getCanvas().setAttribute("aria-label", t("Map", "Mapa"));
    function label(selector: string, title: string): void {
      const control = container.querySelector(selector);
      control?.setAttribute("aria-label", title);
      control?.setAttribute("title", title);
    }
    label(".maplibregl-ctrl-zoom-in", t("Zoom in", "Acercar"));
    label(".maplibregl-ctrl-zoom-out", t("Zoom out", "Alejar"));
    label(
      ".maplibregl-ctrl-attrib-button",
      t("Toggle attribution", "Mostrar u ocultar atribución"),
    );
  }, [layer, t]);
  return t("Railway map", "Mapa ferroviario");
}
