"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource } from "maplibre-gl";
import { type JSX, type RefObject, useEffect, useRef, useState } from "react";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import type { RailPath } from "@/app/interfaces/rail-path";
import { TrainChoices } from "./cluster-choices";
import type { ClusterChoices, TrainSelection } from "../train-selection";
import type { TrainLayer } from "./train-interactions";

type MapProps = {
  path?: RailPath | null;
  fleet: FleetSnapshot | null;
  selection: TrainSelection;
  onSelect: (selection: TrainSelection) => void;
};

type RailwayMapState = {
  container: RefObject<HTMLDivElement | null>;
  status: "loading" | "ready" | "error";
  missingOverview: boolean;
  layer?: TrainLayer;
};

function useRailwayMap(
  onSelect: MapProps["onSelect"],
  setChoices: (choices?: ClusterChoices) => void,
): RailwayMapState {
  const container = useRef<HTMLDivElement>(null);
  const [trainLayer, setTrainLayer] = useState<TrainLayer>();
  const [status, setStatus] = useState<RailwayMapState["status"]>("loading");
  const [missingOverview, setMissingOverview] = useState(false);

  useEffect(() => {
    let disposed = false;
    let map: import("maplibre-gl").Map | undefined;

    function unavailable(): void {
      if (!disposed) setStatus("error");
    }

    async function start(): Promise<void> {
      const [{ createMap }, { createTrainLayer }] = await Promise.all([
        import("./create-map"),
        import("./train-interactions"),
      ]);
      if (disposed || !container.current) return;
      map = createMap(container.current);
      map.on("error", (event) => {
        if ("sourceId" in event && event.sourceId === "railways") {
          setMissingOverview(true);
          return;
        }
        unavailable();
      });
      map.on("load", ({ target }) => {
        if (disposed) return;
        const source = target.getSource<GeoJSONSource>("trains");
        if (!source) return unavailable();
        setTrainLayer(createTrainLayer(source, onSelect, setChoices));
        setStatus((current) => (current === "loading" ? "ready" : current));
      });
    }

    start().catch(unavailable);
    return (): void => {
      disposed = true;
      map?.remove();
    };
  }, [onSelect, setChoices]);

  return { container, status, missingOverview, layer: trainLayer };
}

function HomeButton({ reset }: { reset: () => void }): JSX.Element {
  return (
    <div className="maplibregl-ctrl maplibregl-ctrl-group absolute right-[10px] bottom-[10px]">
      <button
        type="button"
        aria-label="Reset map to Spain overview"
        title="Reset map to Spain overview"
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
  const { container, status, missingOverview, layer } = useRailwayMap(props.onSelect, setChoices);
  const { fleet, selection, path } = props;
  // The map and the first fleet message can arrive in either order.
  useEffect(() => layer?.update(fleet, selection), [layer, fleet, selection]);
  useEffect(() => layer?.highlight(path), [layer, path]);

  return (
    <main aria-label="Railway map" className="relative min-w-0 bg-muted">
      <div ref={container} className="absolute! inset-0" />
      {status === "ready" && layer && <HomeButton reset={layer.reset} />}
      {choices && layer && (
        <TrainChoices
          choices={choices}
          fleet={props.fleet}
          onSelect={layer.select}
          dismiss={layer.dismiss}
        />
      )}
      {missingOverview && status === "ready" && (
        <p
          role="status"
          className="pointer-events-none absolute top-3 left-3 rounded bg-background px-3 py-2 text-xs"
        >
          Railway overview unavailable
        </p>
      )}
      {status !== "ready" && (
        <p
          role="status"
          className="absolute inset-0 grid place-items-center bg-muted p-6 text-center text-sm text-muted-foreground"
        >
          {status === "loading"
            ? "Loading map…"
            : "Map unavailable. Check the local archive and WebGL support."}
        </p>
      )}
    </main>
  );
}
