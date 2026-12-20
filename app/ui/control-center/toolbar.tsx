import { useLanguage } from "../language";
import type { JSX } from "react";
export { FilterPanel } from "./filter-panel";
const icon = {
  "aria-hidden": true,
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
};
function FilterIcon(): JSX.Element {
  return (
    <svg {...icon}>
      <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
      <circle cx="9" cy="7" r="3" />
      <circle cx="15" cy="17" r="3" />
    </svg>
  );
}

export function FilterButton({
  menu,
  toggleMenu,
}: {
  menu: boolean;
  toggleMenu: () => void;
}): JSX.Element {
  const { t } = useLanguage();
  return (
    <button
      id="filters"
      aria-label={t("Filters", "Filtros")}
      aria-keyshortcuts="F"
      title={t("Filters (F)", "Filtros (F)")}
      aria-controls={menu ? "filter-panel" : undefined}
      className="absolute top-2 left-2 z-2 grid size-11 place-items-center rounded-xl border bg-background shadow-md aria-[expanded=false]:hover:bg-muted aria-expanded:bg-primary aria-expanded:text-primary-foreground @min-[660px]:top-3 @min-[660px]:left-4"
      aria-expanded={menu}
      onClick={toggleMenu}
    >
      <FilterIcon />
    </button>
  );
}
