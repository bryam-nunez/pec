import type { AssistantPanel } from "./use-explorer";
import { type JSX } from "react";
import { useLanguage } from "../language";

export function AssistantToggle({ ui }: { ui: AssistantPanel }): JSX.Element {
  const { t } = useLanguage();
  const label = ui.collapsed
    ? t("Expand AI assistant", "Expandir asistente de IA")
    : t("Collapse AI assistant", "Contraer asistente de IA");
  return (
    <button
      type="button"
      className="header-action assistant-toggle"
      aria-expanded={!ui.collapsed}
      aria-controls="passenger-panel"
      aria-label={label}
      title={label}
      onClick={() => ui.collapse(!ui.collapsed)}
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <rect x="2" y="4" width="20" height="16" rx="3" />
        <path d="M15 4v16" />
        <path d={ui.collapsed ? "M10 9l-3 3 3 3" : "M7 9l3 3-3 3"} />
      </svg>
    </button>
  );
}
