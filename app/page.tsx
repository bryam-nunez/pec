import { Effect } from "effect";
import type { JSX } from "react";
import { recording } from "@/app/config/fleet";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";
import { LiveControlCenter } from "@/app/ui/control-center/live-control-center";

export const dynamic = "force-dynamic";

export default function Home(): JSX.Element {
  const snapshot = Effect.runSync(currentFleet.current);
  return <LiveControlCenter initialFleet={snapshot} recorded={Boolean(recording)} />;
}
