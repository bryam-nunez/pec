import { useEffect, useRef, type JSX } from "react";
import { OverviewPanel } from "./overview";

export function MonitorPane({ close }: { close: (open: boolean) => void }): JSX.Element {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus();
    return (): void => {
      document.getElementById("monitor-toggle")?.focus();
    };
  }, []);
  return (
    <section
      role="dialog"
      aria-label="Monitoring"
      id="monitoring-pane"
      className="absolute inset-2 z-30 mx-auto max-w-7xl overflow-hidden rounded-2xl border bg-background text-foreground shadow-2xl @min-[700px]:inset-6"
    >
      <button
        ref={button}
        type="button"
        onClick={() => close(false)}
        aria-label="Close monitoring"
        className="absolute top-4 right-4 z-10 grid size-8 place-items-center rounded-full border bg-background text-lg hover:bg-muted"
      >
        ×
      </button>
      <div className="h-full overflow-auto overscroll-contain">
        <OverviewPanel />
      </div>
    </section>
  );
}
