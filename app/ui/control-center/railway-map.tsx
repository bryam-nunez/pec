"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";

export function RailwayMap() {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let disposed = false;
    let map: import("maplibre-gl").Map | undefined;

    function unavailable() {
      if (!disposed) setStatus("error");
    }

    async function start() {
      const { createMap } = await import("./create-map");
      if (disposed || !container.current) return;
      map = createMap(container.current);
      map.on("error", unavailable);
      map.on("load", () => setStatus((current) => (current === "loading" ? "ready" : current)));
    }

    start().catch(unavailable);
    return () => {
      disposed = true;
      map?.remove();
    };
  }, []);

  return (
    <main aria-label="Railway map" className="relative min-w-0 bg-muted">
      <div ref={container} className="absolute! inset-0" />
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
