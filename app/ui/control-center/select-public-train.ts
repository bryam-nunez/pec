import type { MapTarget } from "./map-commands";
import type { TrainPosition } from "@/app/interfaces/fleet";

function route(train: TrainPosition): string {
  return [train.line ?? train.productName, train.originName, train.destinationName]
    .filter(Boolean)
    .join(" · ");
}
export function selectPublicTrain(code: string, target: MapTarget, id?: string): string {
  const es = target.language === "es";
  const matches = target.trains.filter(
    (train) =>
      (id === undefined || train.id === id) && train.trainCode.toUpperCase() === code.toUpperCase(),
  );
  if (!matches.length)
    return es
      ? "El tren " + code + " no figura en la última actualización. El mapa no ha cambiado."
      : "Train " + code + " is unavailable in the latest fleet. The map is unchanged.";
  const visible = matches.filter((train) => target.visible.some((item) => item.id === train.id));
  const train = matches.length === 1 ? matches[0] : visible.length === 1 ? visible[0] : undefined;
  if (!train) return ambiguous(matches, code, es);
  if (!visible.length) target.apply([]);
  if (target.panel && !target.panel.visibility.Trains)
    target.panel.setVisibility({ ...target.panel.visibility, Trains: true });
  target.select(train);
  return selected(train, visible.length > 0, es);
}
function selected(train: TrainPosition, visible: boolean, es: boolean): string {
  return [
    (es ? "Tren seleccionado " : "Selected train ") + train.trainCode,
    route(train),
    visible
      ? ""
      : es
        ? "Se han quitado los filtros para mostrar este tren."
        : "Cleared filters to reveal this train.",
  ]
    .filter(Boolean)
    .join(" · ");
}

function ambiguous(matches: TrainPosition[], code: string, es: boolean): string {
  return (
    (es ? "Varios trenes comparten el número " : "Several trains share ") +
    code +
    (es
      ? ". Filtra por línea o destino primero.\n\n"
      : ". Narrow the map by line or destination first.\n\n") +
    matches
      .slice(0, 5)
      .map((item) => "- " + route(item))
      .join("\n")
  );
}
