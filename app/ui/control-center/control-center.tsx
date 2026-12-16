export function ControlCenter() {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_minmax(18rem,1fr)_auto_auto] bg-background text-foreground md:grid-cols-[minmax(0,1fr)_clamp(18rem,28vw,26rem)] md:grid-rows-[auto_1fr_auto]">
      <header className="flex items-center gap-3 border-b px-4 py-4 sm:px-6">
        <span className="font-bold tracking-tight">PEC</span>
        <h1 className="border-l pl-3 text-sm font-medium">Rail control center</h1>
        <span className="ml-auto rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
          Preview
        </span>
      </header>
      <RailwayMap />
      <Assistant />
      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-3 text-xs sm:px-6">
        <span className="font-medium">Network status</span>
        <span className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full border border-current" aria-hidden="true" />
          No feed connected
        </span>
      </footer>
    </div>
  );
}

function RailwayMap() {
  return (
    <main
      aria-label="Railway map"
      className="relative grid place-items-center bg-muted/50 p-6 text-center"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[20px_20px]"
      />
      <div className="relative">
        <svg
          aria-hidden="true"
          className="mx-auto mb-4 text-muted-foreground"
          width="72"
          height="44"
          viewBox="0 0 72 44"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M7 36h12c13 0 19-28 33-28h13M19 36c13 0 19-14 33-14h13" />
          <g fill="var(--background)">
            <circle cx="7" cy="36" r="4" />
            <circle cx="65" cy="8" r="4" />
            <circle cx="65" cy="22" r="4" />
          </g>
        </svg>
        <h2 className="text-xl font-semibold tracking-tight">Spain’s railway network</h2>
        <p className="mt-1 text-sm text-muted-foreground">Map unavailable in this preview</p>
      </div>
    </main>
  );
}

function Assistant() {
  return (
    <aside
      aria-labelledby="assistant-heading"
      className="flex flex-col border-t md:col-start-2 md:row-[1/4] md:border-t-0 md:border-l"
    >
      <h2 id="assistant-heading" className="border-b px-5 py-4 text-sm leading-6 font-semibold">
        Assistant
      </h2>
      <p className="m-auto max-w-xs px-6 py-8 text-center text-sm text-muted-foreground">
        Chat is unavailable in this preview.
      </p>
    </aside>
  );
}
