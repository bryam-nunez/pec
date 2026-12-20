import { matchingStops, normalize, type Trains } from "./network";
import type { Station } from "@/app/interfaces/stations";

export function stationChoice(
  text: string,
  stations: readonly Station[],
  trains: Trains,
  language?: "en" | "es",
): Station | string {
  const results = matchingStops(text, [...stations], trains);
  const code = results.find((s) => s.code === text);
  if (code) return code;
  const exact = results.filter((s) => normalize(s.name) === normalize(text));
  if (exact.length === 1) return exact[0];
  if (results.length === 1) return results[0];
  if (!results.length)
    return language === "es"
      ? "No hay estaciones que coincidan con " + text + "."
      : "I couldn't find a station matching " + text + ".";
  const labels = results.slice(0, 4).map((s) => s.name + " (" + s.code + ")");
  return (
    (language === "es" ? "¿A qué estación te refieres? " : "Which station do you mean? ") +
    labels.join(", ") +
    "."
  );
}
