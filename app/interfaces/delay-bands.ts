export const bands = [
  ["On time or early", "#00857c", 0],
  ["1–5 min", "#facc15", 5],
  ["6–15 min", "#fb923c", 15],
  ["16–30 min", "#ef4444", 30],
  ["Over 30 min", "#881337", Infinity],
  ["Unknown", "#94a3b8", Infinity],
] as const;
export function band(minutes: number | null): number {
  return minutes === null ? 5 : bands.findIndex(([, , limit]) => minutes <= limit);
}
