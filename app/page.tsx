import type { JSX } from "react";
import { recording } from "@/app/backend/runtime/settings";
import { readFleet } from "@/app/backend/runtime/fleet";
import { LiveControlCenter } from "@/app/ui/control-center/live-control-center";

export const dynamic = "force-dynamic";

export default function Home(): JSX.Element {
  const snapshot = readFleet();
  return <LiveControlCenter initialFleet={snapshot} recorded={Boolean(recording)} />;
}
