type DelaySummary =
  | { total: number; late: number; worstDelay: number }
  | { total: number; late: null; worstDelay: null };

export function summarizeDelays(delays: readonly (number | null)[]): DelaySummary {
  const total = delays.length;
  const known = delays.filter((minutes) => minutes !== null);
  if (known.length === 0) return { total, late: null, worstDelay: null };

  const late = known.filter((minutes) => minutes > 0);
  return { total, late: late.length, worstDelay: Math.max(0, ...late) };
}

export function formatDelay(minutes: number | null): string {
  if (minutes === null) return "Unknown";
  if (minutes === 0) return "On time";
  if (minutes < 0) return `${-minutes} min early`;
  return `${minutes} min late`;
}
