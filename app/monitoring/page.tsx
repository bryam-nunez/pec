"use client";
import type { JSX } from "react";
import { useTheme } from "../ui/control-center/network-header";
import { OverviewPanel } from "../ui/monitoring/overview";
export default function Monitoring(): JSX.Element {
  const { dark } = useTheme();
  return (
    <main
      className={(dark ? "dark " : "") + "min-h-dvh bg-background text-foreground tabular-nums"}
    >
      <title>Monitoring · PEC</title>
      <OverviewPanel />
    </main>
  );
}
