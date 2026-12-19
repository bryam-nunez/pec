import { Effect } from "effect";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";
import { LiveControlCenter } from "@/app/ui/control-center/live-control-center";

export const dynamic = "force-dynamic";

export default function Home() {
  const snapshot = Effect.runSync(currentFleet.current);
  return <LiveControlCenter initialCount={snapshot?.trains.length ?? null} />;
}
