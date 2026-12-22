import { useCallback, useState } from "react";
import type { FleetSnapshot, TrainPosition } from "@/app/interfaces/fleet";
import type { Station } from "@/app/interfaces/stations";
import type { TrainLayer } from "./railway-map/train-interactions";
import { useFollow, type Follow } from "./use-follow";
import { useItinerary } from "./use-journey";

export type Selection = {
  active?: TrainPosition;
  follow: Follow;
  itinerary: ReturnType<typeof useItinerary>;
  station?: Station;
  open: (s: Station) => void;
  select: (id: string | null) => void;
};
export function useSelection(
  layer: TrainLayer | undefined,
  fleet: FleetSnapshot | null,
  setMenu: (open: boolean) => void,
  close: () => void,
): Selection {
  const [id, setId] = useState<string | null>(null);
  const [station, setStation] = useState<Station>();
  const active = fleet?.trains.find((t) => t.id === id);
  if (id && !active) setId(null);
  const select = useCallback(
    (value: string | null) => {
      close();
      setStation(undefined);
      setId(value);
      if (value) setMenu(false);
    },
    [setMenu, close],
  );
  const open = useCallback(
    (s: Station) => {
      close();
      setId(null);
      setStation(s);
      setMenu(false);
    },
    [setMenu, close],
  );
  const follow = useFollow(layer, active);
  const itinerary = useItinerary(active);
  return { active, station, open, select, follow, itinerary };
}
