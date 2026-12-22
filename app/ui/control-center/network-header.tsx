import { AssistantToggle } from "./assistant-panel";
import { useLanguage } from "../language";
import { mapLabel } from "./map-language";
import { type JSX, useEffect, useState } from "react";
import type { useExplorer } from "./use-explorer";

export { LanguageProvider, useLanguage } from "../language";
const madrid = (locale: string): Intl.DateTimeFormat =>
  new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Madrid",
    dateStyle: "medium",
    timeStyle: "medium",
  });
const preference = "pec.theme";

export function useTheme(): { dark: boolean; toggle: () => void } {
  const [dark, setDark] = useState(false);
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (manual) return;
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    function sync(): void {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(preference);
      } catch {
        // Private browsing can block storage.
      }
      setDark(saved === "dark" || (saved !== "light" && system.matches));
    }
    sync();
    system.addEventListener("change", sync);
    return (): void => system.removeEventListener("change", sync);
  }, [manual]);
  function toggle(): void {
    setManual(true);
    setDark(!dark);
    try {
      localStorage.setItem(preference, dark ? "light" : "dark");
    } catch {
      // The toggle still works for this page.
    }
  }
  return { dark, toggle };
}

function ThemeButton({ dark, toggle }: ReturnType<typeof useTheme>): JSX.Element {
  const { t } = useLanguage();
  const label = dark
    ? t("Switch to light mode", "Cambiar a modo claro")
    : t("Switch to dark mode", "Cambiar a modo oscuro");
  return (
    <button
      type="button"
      className="header-action"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M20.9 13A9 9 0 1 1 11 3.1 7 7 0 0 0 20.9 13Z" />
        )}
      </svg>
    </button>
  );
}

function RepositoryLink(): JSX.Element {
  const { t } = useLanguage();
  return (
    <a
      className="header-action"
      aria-label={t("PEC on GitHub", "PEC en GitHub")}
      title={t("PEC on GitHub", "PEC en GitHub")}
      href="https://github.com/bryam-nunez/pec"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 .5a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.41-4.04-1.41-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.85 1.24 1.85 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.46-1.33-5.46-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
      </svg>
    </a>
  );
}

type HeaderProps = {
  source: string;
  updatedAt?: string;
  warning?: string;
  ui: ReturnType<typeof useExplorer>;
  theme: ReturnType<typeof useTheme>;
};

function statusLabel(
  source: string,
  offline: boolean,
  warning: boolean,
  ready: boolean,
): [string, string] {
  if (offline) return ["Offline", "bg-red-500"];
  if (warning) return ["Reconnecting", "bg-amber-500"];
  if (source !== "Live feed") return [source, "bg-neutral-400"];
  return ready ? [source, "bg-green-500"] : ["Connecting", "bg-amber-500"];
}

function FeedStatus({
  source,
  updatedAt,
  warning,
}: Pick<HeaderProps, "source" | "updatedAt" | "warning">): JSX.Element {
  const { t, language } = useLanguage();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    function sync(): void {
      setOffline(!navigator.onLine);
    }
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return (): void => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  const [label, color] = statusLabel(source, offline, Boolean(warning), Boolean(updatedAt));
  return (
    <div className="feed-status text-xs">
      <span className={`size-2 shrink-0 rounded-full ${color}`} aria-hidden="true" />
      <span>
        {mapLabel(label, language)}
        {updatedAt && (
          <span className="feed-separator" aria-hidden="true">
            {" "}
            ·{" "}
          </span>
        )}
      </span>
      {updatedAt && (
        <time
          dateTime={updatedAt}
          title={t(
            "Last fleet update · Madrid time",
            "Última actualización de la flota · Hora de Madrid",
          )}
          className="text-muted-foreground tabular-nums"
        >
          {madrid(t("en-GB", "es-ES")).format(new Date(updatedAt))}
        </time>
      )}
    </div>
  );
}

export function Header({ ui, theme, ...feed }: HeaderProps): JSX.Element {
  const { language, t, toggle } = useLanguage();
  const switchLabel = t("Cambiar a español", "Switch to English");
  function open(): void {
    ui.monitor(false);
    ui.setMenu(false);
    ui.show(true);
  }
  return (
    <header className="network-header">
      <div className="network-identity">
        <RailBrand />
        <h1 className="sr-only">{t("Rail control center", "Centro de control ferroviario")}</h1>
        <FeedStatus {...feed} />
      </div>
      <div className="network-actions">
        <MonitoringButton ui={ui} />
        <button
          type="button"
          className="header-action text-xs font-semibold"
          aria-label={switchLabel}
          title={switchLabel}
          lang={t("es", "en")}
          onClick={toggle}
        >
          {language === "en" ? "ES" : "EN"}
        </button>
        <ThemeButton {...theme} />
        <span aria-hidden="true" className="header-divider h-4" />
        <RepositoryLink />
        <AssistantToggle ui={ui} />
        <button
          id="open-panel"
          aria-expanded={ui.assistant}
          aria-controls="passenger-panel"
          aria-label={t("Open AI assistant", "Abrir asistente de IA")}
          className="whitespace-nowrap text-sm font-semibold md:hidden"
          onClick={open}
        >
          {t("AI", "IA")}
          <span className="max-[610px]:hidden">{t(" assistant", " · Asistente")}</span>
        </button>
      </div>
    </header>
  );
}

function MonitoringButton({ ui }: Pick<HeaderProps, "ui">): JSX.Element {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      className="header-action"
      id="monitor-toggle"
      aria-pressed={ui.monitoring}
      onClick={() => ui.monitor(!ui.monitoring)}
      aria-label={t("Monitoring", "Monitorización")}
      title={
        ui.monitoring
          ? t("Return to map", "Volver al mapa")
          : t("Show monitoring", "Ver monitorización")
      }
    >
      <svg
        width="18"
        height="18"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {ui.monitoring ? (
          <path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16" />
        ) : (
          <path d="M2 12h5l3-9 4 18 3-9h5" />
        )}
      </svg>
    </button>
  );
}

function RailBrand(): JSX.Element {
  return (
    <span className="rail-brand">
      <svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="9" fill="currentColor" />
        <path
          d="M5 21h6l10-10h6M5 15h5l5-5m2 12 5-5h5"
          stroke="var(--background)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      PEC
    </span>
  );
}
