import type { JSX } from "react";
export { FilterPanel } from "./filter-panel";
const icon = {
  "aria-hidden": true,
  width: 16,
  height: 16,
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
  return (
    <button
      id="filters"
      aria-controls={menu ? "filter-panel" : undefined}
      className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
      aria-expanded={menu}
      onClick={() => toggleMenu()}
    >
      <FilterIcon /> Filters
    </button>
  );
}
