import { useLanguage } from "../../language";
import type { JSX } from "react";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { selectedTrains, type ClusterChoices, type TrainSelection } from "../train-selection";
import { TrainHeading, trainLabel, TrainSummary } from "../train-label";

type Props = {
  fleet: FleetSnapshot | null;
  choices: ClusterChoices;
  onSelect: (selection: TrainSelection) => void;
  dismiss: () => void;
};

export function TrainChoices({ fleet, choices, onSelect, dismiss }: Props): JSX.Element | null {
  const { t, language } = useLanguage();
  const trains = selectedTrains(fleet, choices.ids);
  if (!trains.length) return null;
  const counts = new Map<string, number>();
  for (const { trainCode } of trains) counts.set(trainCode, (counts.get(trainCode) ?? 0) + 1);

  return (
    <ul
      data-train-choices
      aria-label={t("Trains at this position", "Trenes en esta ubicación")}
      onMouseLeave={dismiss}
      className="absolute z-10 max-h-[45%] w-80 max-w-full -translate-x-1/2 divide-y overflow-y-auto overscroll-contain rounded-lg bg-background text-sm tabular-nums shadow-lg ring-1 ring-black/10"
      style={{
        left: `clamp(min(50%, 10rem), ${choices.x}px, max(50%, 100% - 10rem))`,
        ...(choices.above
          ? { bottom: `calc(100% - ${choices.y}px + 5px)` }
          : { top: choices.y + 5 }),
      }}
    >
      {trains.map((train) => {
        const { id, trainCode } = train;
        const label = trainLabel(train, language);
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => {
                dismiss();
                onSelect(id);
              }}
              className="block min-h-12 w-full cursor-pointer border-l-4 border-transparent py-3 pr-5 pl-4 text-left hover:bg-muted focus-visible:-outline-offset-2"
            >
              <TrainHeading label={label} />
              <TrainSummary label={label} />
              {counts.get(trainCode) !== 1 && (
                <span className="block text-xs wrap-anywhere text-muted-foreground">{id}</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
