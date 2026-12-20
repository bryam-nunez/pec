import { translate, type Language } from "../../language";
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

export function formatDelay(minutes: number | null, language: Language = "en"): string {
  if (minutes === null) return translate(language, "Unknown", "Sin datos");
  if (minutes === 0) return translate(language, "On time", "En hora");
  if (minutes < 0)
    return translate(language, `${-minutes} min early`, `${-minutes} min de adelanto`);
  return translate(language, `${minutes} min late`, `${minutes} min de retraso`);
}
