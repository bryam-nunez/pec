import type { Coordinate } from "../../../../interfaces/rail-path.ts";

export const stationToleranceMetres = 250;

export function distance(a: Coordinate, b: Coordinate): number {
  const scale = Math.cos((a[1] * Math.PI) / 180);
  return 111195 * Math.hypot((a[0] - b[0]) * scale, a[1] - b[1]);
}

// A fractional index keeps two stations on the same segment in travel order.
export function fraction(a: Coordinate, b: Coordinate, station: Coordinate): number {
  const scale = Math.cos((station[1] * Math.PI) / 180);
  const dx = (b[0] - a[0]) * scale;
  const dy = b[1] - a[1];
  const squared = dx * dx + dy * dy;
  if (squared === 0) return 0;
  const along = (station[0] - a[0]) * scale * dx + (station[1] - a[1]) * dy;
  return Math.max(0, Math.min(1, along / squared));
}

export function position(line: readonly Coordinate[], at: number): Coordinate {
  const i = Math.floor(at);
  const a = line[i];
  if (i === at) return a;
  const b = line[i + 1];
  return [a[0] + (b[0] - a[0]) * (at - i), a[1] + (b[1] - a[1]) * (at - i)];
}

function nearest(line: readonly Coordinate[], point: Coordinate): number {
  let best = stationToleranceMetres;
  let index = -1;
  for (let i = 0; i < line.length - 1; i++) {
    const at = i + fraction(line[i], line[i + 1], point);
    const metres = distance(position(line, at), point);
    if (metres <= best) {
      index = at;
      best = metres;
    }
  }
  return index;
}

export type Anchor = { at: number; point: Coordinate };
export function align(
  line: readonly Coordinate[],
  stations: readonly (Coordinate | undefined)[],
): Anchor[] | undefined {
  const anchors: Anchor[] = [];
  let previous = -1;
  for (const point of stations) {
    if (!point) return undefined;
    const at = nearest(line, point);
    if (at <= previous) return undefined;
    anchors.push({ at, point });
    previous = at;
  }
  return anchors;
}
