import type { Coordinate } from "../../../../interfaces/rail-path.ts";
import { distance, position } from "./railway-alignment.ts";

type Trace = { line: Coordinate[]; progress: number[]; length: number };

function trace(line: Coordinate[]): Trace {
  const progress = [0];
  for (let i = 1; i < line.length; i++) {
    progress.push(progress[i - 1] + distance(line[i - 1], line[i]));
  }
  const length = progress[progress.length - 1];
  return { line, length, progress: progress.map((m) => m / length) };
}

// Walk both lines at equal fractional progress. Check every bend on both lines:
// between successive bends the separation vector varies linearly.
function within(a: Trace, b: Trace, scale: number): boolean {
  let j = 0;
  for (const [i, t] of a.progress.entries()) {
    while (b.progress[j + 1] < t) j++;
    const fraction = (t - b.progress[j]) / (b.progress[j + 1] - b.progress[j]);
    const [x, y] = position(b.line, j + fraction);
    const [lon, lat] = a.line[i];
    if (111195 * Math.hypot((lon - x) * scale, lat - y) > 15) return false;
  }
  return true;
}

function sameCorridor(a: Trace, b: Trace): boolean {
  // Use the widest longitude scale along these Spanish tracks for a conservative bound.
  const south = Math.min(...a.line.map((p) => p[1]), ...b.line.map((p) => p[1]));
  const scale = Math.cos((south * Math.PI) / 180);
  return within(a, b, scale) && within(b, a, scale);
}

// A small score difference may just reflect rounding in the map geometry.
// The score is measured in metres including the stop and join penalties.
const nearTieMetres = 5;

export function corridor(
  lines: Coordinate[][],
  penalty: (line: Coordinate[]) => number,
): Coordinate[] | undefined {
  const ranked = lines
    .map(trace)
    .map((candidate) => ({
      candidate,
      cost: candidate.length + penalty(candidate.line),
    }))
    .sort((a, b) => a.cost - b.cost);
  const best = ranked.at(0);
  if (!best || !Number.isFinite(best.cost)) return undefined;

  // Only close contenders can make the winner uncertain. Check every pair
  // in that group so a middle track cannot hide a fork on either side.
  const contenders: Trace[] = [];
  for (const { candidate, cost } of ranked) {
    if (cost - best.cost > nearTieMetres) break;
    if (!candidate.length || contenders.some((other) => !sameCorridor(other, candidate)))
      return undefined;
    contenders.push(candidate);
  }
  return best.candidate.line;
}
