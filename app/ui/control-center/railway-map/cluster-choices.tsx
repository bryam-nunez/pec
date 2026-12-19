import type { JSX } from "react";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { selectedTrains, type ClusterChoices, type TrainSelection } from "../train-selection";
import { formatDelay } from "./train-preview";

type Props = {
  fleet: FleetSnapshot | null;
  choices: ClusterChoices;
  onSelect: (selection: TrainSelection) => void;
  dismiss: () => void;
};

export function TrainChoices({ fleet, choices, onSelect, dismiss }: Props): JSX.Element | null {
  const trains = selectedTrains(fleet, choices.ids);
  if (!trains.length) return null;
  const counts = new Map<string, number>();
  for (const { trainCode } of trains) counts.set(trainCode, (counts.get(trainCode) ?? 0) + 1);

  return (
    <ul
      data-train-choices
      aria-label="Trains at this position"
      onMouseLeave={dismiss}
      className="absolute z-10 max-h-[45%] w-64 max-w-full -translate-x-1/2 divide-y overflow-y-auto overscroll-contain rounded-lg bg-background text-sm tabular-nums shadow-lg ring-1 ring-black/10"
      style={{
        left: `clamp(min(50%, 8rem), ${choices.x}px, max(50%, 100% - 8rem))`,
        ...(choices.above
          ? { bottom: `calc(100% - ${choices.y}px + 5px)` }
          : { top: choices.y + 5 }),
      }}
    >
      {trains.map(({ id, trainCode, delayMinutes }) => {
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => {
                dismiss();
                onSelect(id);
              }}
              className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 border-l-4 border-transparent py-3 pr-5 pl-4 text-left hover:bg-muted focus-visible:-outline-offset-2"
            >
              <span className="min-w-0 font-medium wrap-anywhere">
                {trainCode}
                {counts.get(trainCode) !== 1 && (
                  <span className="block text-xs font-normal text-muted-foreground">{id}</span>
                )}
              </span>
              <span className="shrink-0">{formatDelay(delayMinutes)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
