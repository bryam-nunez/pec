import type { TrainPosition } from "@/app/interfaces/fleet";
import type { Station } from "@/app/interfaces/stations";
import type { ChatInput } from "@/app/interfaces/chat";

export type Focus = { notice?: string; train?: TrainPosition; station?: Station; line?: string };

export function focusKey(focus: Focus): string {
  return focus.notice ?? focus.train?.id ?? focus.station?.code ?? focus.line ?? "empty";
}

export function attachment({ notice, train, station, line }: Focus): ChatInput["selection"] {
  if (notice) return { kind: "notice", key: notice };
  if (train) return { kind: "train", key: train.id };
  if (station) return { kind: "station", key: station.code };
  return line ? { kind: "line", key: line } : undefined;
}

export function contextLabel({ notice, train, station, line }: Focus): string | undefined {
  if (notice) return "Renfe alert " + notice;
  return train ? "Train " + train.trainCode : station?.name || (line && "Line " + line);
}
