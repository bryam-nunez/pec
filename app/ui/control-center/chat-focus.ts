import type { TrainPosition } from "@/app/interfaces/fleet";
import type { Station } from "@/app/interfaces/stations";
import type { ChatInput } from "@/app/interfaces/chat";

export type Focus = { train?: TrainPosition; station?: Station; line?: string };

export function focusKey(focus: Focus): string {
  return focus.train?.id ?? focus.station?.code ?? focus.line ?? "empty";
}

export function attachment({ train, station, line }: Focus): ChatInput["selection"] {
  if (train) return { kind: "train", key: train.id };
  if (station) return { kind: "station", key: station.code };
  return line ? { kind: "line", key: line } : undefined;
}

export function contextLabel({ train, station, line }: Focus): string | undefined {
  return train ? "Train " + train.trainCode : station?.name || (line && "Line " + line);
}
