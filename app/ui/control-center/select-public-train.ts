import type { MapTarget } from "./map-commands";
import type { TrainPosition } from "@/app/interfaces/fleet";

function route(train: TrainPosition): string {
  return [train.line ?? train.productName, train.originName, train.destinationName]
    .filter(Boolean)
    .join(" · ");
}
export function selectPublicTrain(code: string, target: MapTarget, id?: string): string {
  const matches = target.trains.filter(
    (train) =>
      (id === undefined || train.id === id) && train.trainCode.toUpperCase() === code.toUpperCase(),
  );
  if (!matches.length)
    return "Train " + code + " is unavailable in the latest fleet. The map is unchanged.";
  const visible = matches.filter((train) => target.visible.some((item) => item.id === train.id));
  const train = matches.length === 1 ? matches[0] : visible.length === 1 ? visible[0] : undefined;
  if (!train)
    return (
      "Several trains share " +
      code +
      ". Narrow the map by line or destination first.\n\n" +
      matches
        .slice(0, 5)
        .map((item) => "- " + route(item))
        .join("\n")
    );
  if (!visible.length) target.apply([]);
  if (target.panel && !target.panel.visibility.Trains)
    target.panel.setVisibility({ ...target.panel.visibility, Trains: true });
  target.select(train);
  return [
    "Selected train " + train.trainCode,
    route(train),
    visible.length ? "" : "Cleared filters to reveal this train.",
  ]
    .filter(Boolean)
    .join(" · ");
}
