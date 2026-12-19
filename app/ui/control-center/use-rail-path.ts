import { Schema } from "effect";
import { useEffect, useState } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { RailPath } from "@/app/interfaces/rail-path";

const decode = Schema.decodeUnknownSync(Schema.NullOr(RailPath));
type Loaded = { key: string; path: RailPath | null };

export function journeyKey(train: TrainPosition): string {
  return JSON.stringify([
    train.id,
    train.type,
    train.trainCode,
    train.tripId,
    train.originCode,
    train.destinationCode,
    train.nextStationCode,
  ]);
}

export function useRailPath(train: TrainPosition | undefined): RailPath | null | undefined {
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
    async function load(url: string, selection: string): Promise<void> {
      try {
        const response = await fetch(url, { signal });
        const path = response.ok ? decode(await response.json()) : null;
        if (!signal.aborted) setLoaded({ key: selection, path });
      } catch {
        if (!signal.aborted) setLoaded({ key: selection, path: null });
      }
    }
    void load("/api/trains/" + encodeURIComponent(id) + "?view=path", key);
    return (): void => controller.abort();
  }, [id, key]);

  return loaded && loaded.key === key ? loaded.path : undefined;
}
