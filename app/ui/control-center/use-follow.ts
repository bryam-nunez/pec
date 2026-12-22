import { useEffect, useState } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import type { TrainLayer } from "./railway-map/train-interactions";

export type Follow = { active: boolean; toggle: () => void };

export function useFollow(layer?: TrainLayer, train?: TrainPosition): Follow {
  const [target, setTarget] = useState<string>();
  const key = train && JSON.stringify([train.id, train.tripId, train.trainCode]);
  const active = !!target && target === key;
  if (target && !active) setTarget(undefined);
  const longitude = train?.longitude;
  const latitude = train?.latitude;
  useEffect(() => {
    if (active && longitude !== undefined && latitude !== undefined)
      layer?.follow({ longitude, latitude });
  }, [active, longitude, latitude, layer]);

  useEffect(() => {
    if (!active || !layer) return;
    const stop = (): void => setTarget(undefined);
    function pan(event: KeyboardEvent): void {
      if (event.key.startsWith("Arrow")) stop();
    }
    const canvas = layer.map.getCanvas();
    layer.map.on("dragstart", stop);
    canvas.addEventListener("keydown", pan);
    return (): void => {
      layer.map.off("dragstart", stop);
      canvas.removeEventListener("keydown", pan);
    };
  }, [active, layer]);
  return { active, toggle: () => setTarget(active ? undefined : key) };
}
