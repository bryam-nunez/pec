import { type JSX, useEffect } from "react";
import type { TrainPosition } from "@/app/interfaces/fleet";
import { Button } from "@/app/ui/shared/button";
import { formatDelay } from "./railway-map/train-preview";
import { TrainJourney } from "./train-journey";
import { selectGroup, type TrainSelection } from "./train-selection";

type PanelProps = {
  trains: TrainPosition[];
  selection: TrainSelection;
  onSelect: (selection: TrainSelection) => void;
};

function TrainRows({ trains, selection, onSelect }: PanelProps): JSX.Element {
  const counts = new Map<string, number>();
  for (const { trainCode } of trains) counts.set(trainCode, (counts.get(trainCode) ?? 0) + 1);

  return (
    <ul className="min-h-0 divide-y overflow-y-auto overscroll-contain text-sm tabular-nums">
      {trains.map(({ id, trainCode, delayMinutes }) => {
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onSelect({ ...selection, activeId: id })}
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

// Replace the request and its displayed result when the reported journey advances.
function journeyKey(train: TrainPosition): string {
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

function useDismiss(onSelect: PanelProps["onSelect"]): void {
  useEffect(() => {
    function dismiss(event: KeyboardEvent): void {
      if (event.key === "Escape") onSelect(selectGroup([]));
    }
    document.addEventListener("keydown", dismiss);
    return (): void => document.removeEventListener("keydown", dismiss);
  }, [onSelect]);
}

export function TrainPanel(props: PanelProps): JSX.Element {
  const { onSelect, trains, selection } = props;
  const active = trains.find((train) => train.id === selection.activeId);
  const title = trains.length === 1 ? "1 train" : trains.length + " trains";
  useDismiss(onSelect);
  return (
    <aside
      aria-labelledby="trains-heading"
      className="flex max-h-[clamp(10rem,36dvh,18rem)] min-w-0 flex-col border-t md:col-start-2 md:row-[1/4] md:h-dvh md:max-h-none md:border-t-0 md:border-l"
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b pr-3 pl-5">
        {active && (
          <Button
            variant="ghost"
            className="-ml-3 mr-2"
            onClick={() => onSelect({ ...selection, activeId: null })}
          >
            <span aria-hidden="true">←</span> Back to trains
          </Button>
        )}
        <h2 id="trains-heading" className="text-sm font-semibold">
          {active ? "Train " + active.trainCode : title}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close train list"
          onClick={() => onSelect(selectGroup([]))}
        >
          <span aria-hidden="true" className="text-xl font-normal">
            ×
          </span>
        </Button>
      </div>
      {active ? (
        <TrainJourney key={journeyKey(active)} train={active} />
      ) : (
        <>
          <div className="flex justify-between border-b bg-muted/50 px-5 py-2 text-xs text-muted-foreground">
            <span>Train</span>
            <span>Delay</span>
          </div>
          <TrainRows {...props} />
        </>
      )}
    </aside>
  );
}
