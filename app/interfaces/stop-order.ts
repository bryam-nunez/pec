import { dedupe } from "effect/Array";
import type { TrainPosition } from "./fleet.ts";

export type StopOrders = {
  date: string;
  trips: Readonly<Record<string, readonly (readonly string[])[] | undefined>>;
};

function occursOnce(codes: readonly string[], code: string): boolean {
  const index = codes.indexOf(code);
  return index >= 0 && index === codes.lastIndexOf(code);
}

function journeySegment(
  records: readonly (readonly string[])[],
  origin: string,
  destination: string,
  next: string | undefined,
): readonly string[] | undefined {
  // Several trip IDs can describe the same stops. Preserve order and repeated visits.
  const candidates = dedupe(records);
  const exact = candidates.filter(
    (codes) => codes.length >= 2 && codes[0] === origin && codes.at(-1) === destination,
  );
  if (exact.length === 1) return exact[0];
  // Never pick a trip, a direction or a repeated station by guessing.
  if (candidates.length !== 1 || !next) return undefined;
  const [codes] = candidates;
  if (!occursOnce(codes, origin) || !occursOnce(codes, destination)) return undefined;
  const start = codes.indexOf(origin);
  const end = codes.indexOf(destination);
  if (start >= end) return undefined;
  return codes.slice(start, end + 1);
}

// A commuter trip ID identifies one scheduled section. Require a second
// live anchor in travel order and never extend past a known endpoint.
function supportedSection(
  train: TrainPosition,
  records: readonly (readonly string[])[],
): readonly string[] | undefined {
  const { nextStationCode: next } = train;
  if (train.type !== "commuter" || !next) return undefined;
  const candidates = dedupe(records);
  const codes = candidates[0];
  if (candidates.length !== 1 || codes.length < 2 || !occursOnce(codes, next)) return undefined;
  return anchorsSection(train, codes) ? codes : undefined;
}

function anchorsSection(train: TrainPosition, codes: readonly string[]): boolean {
  const { originCode, destinationCode, nextStationCode } = train;
  const prefix =
    originCode === codes[0] &&
    occursOnce(codes, codes[0]) &&
    nextStationCode !== originCode &&
    !codes.includes(destinationCode ?? "");
  const suffix =
    destinationCode === codes.at(-1) &&
    occursOnce(codes, codes[codes.length - 1]) &&
    nextStationCode !== destinationCode &&
    !codes.includes(originCode ?? "");
  return prefix || suffix;
}

export function resolveStopOrder(
  train: TrainPosition,
  candidates: readonly (readonly string[])[],
): { codes: readonly string[]; full: boolean } | undefined {
  const { originCode, destinationCode, nextStationCode } = train;
  const full =
    originCode && destinationCode
      ? journeySegment(candidates, originCode, destinationCode, nextStationCode)
      : undefined;
  const codes = full ?? supportedSection(train, candidates);
  if (!codes || (nextStationCode && !occursOnce(codes, nextStationCode))) return undefined;
  return { codes, full: Boolean(full) };
}
