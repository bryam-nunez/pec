import { useLanguage } from "../language";

type Formats = {
  time: (value: number | string) => string;
  number: (value: number | null | undefined) => string;
  duration: (ms: number | null) => string;
  percent: (ratio: number) => string;
  status: (state: string | undefined) => string;
  t: ReturnType<typeof useLanguage>["t"];
};

function formats(locale: string): Omit<Formats, "t" | "status"> {
  const madrid = new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const numbers = new Intl.NumberFormat(locale);
  const percentages = new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return {
    time: (value) => madrid.format(new Date(value)),
    number: (n) => (n == null ? "—" : numbers.format(n)),
    duration: (ms): string => {
      if (ms === null) return "—";
      if (ms > 120000) return ">120 s";
      return ms < 1000 ? numbers.format(ms) + " ms" : numbers.format(ms / 1000) + " s";
    },
    percent: (ratio) => percentages.format(ratio),
  };
}
const locales = { en: formats("en-GB"), es: formats("es-ES") };
export function useFormats(): Formats {
  const { t, language } = useLanguage();
  const states: Record<string, string> = {
    published: t("published", "publicada"),
    recording: t("recording", "grabación"),
    unavailable: t("unavailable", "no disponible"),
    outdated: t("outdated", "desactualizada"),
  };
  return {
    ...locales[language],
    t,
    status: (state) => (state ? (states[state] ?? state) : t("Waiting", "En espera")),
  };
}
