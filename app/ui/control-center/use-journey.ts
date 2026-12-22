import { Schema } from "effect";
import { useEffect, useState } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { Journey, journeyKey, type JourneyView } from "@/app/interfaces/journey";
import type { RailPath } from "@/app/interfaces/rail-path";
import type { Itinerary } from "@/app/interfaces/itinerary";

const decode = Schema.decodeUnknownSync(Journey);
type Loaded = { key: string; result: Journey | null };

async function read(
  id: string,
  key: string,
  view: JourneyView,
  signal: AbortSignal,
): Promise<Journey | null> {
  const url = "/api/trains/" + encodeURIComponent(id) + "?view=" + view;
  const response = await fetch(url, { signal });
  if (!response.ok) return null;
  const result = decode(await response.json());
  // Only SSE updates the displayed train. The response identifies which trip the evidence belongs to.
  return journeyKey(result.live) === key ? result : null;
}

function useJourney(
  train: TrainPosition | undefined,
  view: JourneyView,
): Journey | null | undefined {
  const id = train?.id;
  const key = train && journeyKey(train);
  const [loaded, setLoaded] = useState<Loaded>();
  useEffect(() => {
    if (!id || !key) {
      setLoaded(undefined);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number;
    async function refresh(trainId: string, selection: string): Promise<void> {
      const result = await read(trainId, selection, view, signal).catch(() => null);
      if (signal.aborted) return;
      setLoaded({ key: selection, result });
      if (view === "stops" || !result || !("path" in result && result.path))
        timer = window.setTimeout(() => void refresh(trainId, selection), 60000);
    }
    void refresh(id, key);
    return (): void => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [id, key, view]);
  return loaded?.key === key ? loaded?.result : undefined;
}

export function useRailPath(train: TrainPosition | undefined): RailPath | null | undefined {
  const result = useJourney(train, "path");
  if (result === undefined) return undefined;
  return result && "path" in result ? result.path : null;
}

export function useItinerary(train?: TrainPosition): Itinerary | "loading" | "unavailable" {
  const result = useJourney(train, "stops");
  if (result === undefined) return "loading";
  return result && "itinerary" in result && result.itinerary ? result.itinerary : "unavailable";
}
