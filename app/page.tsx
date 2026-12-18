import { Effect } from "effect";
import { currentFleet } from "@/app/backend/pipelines/current-fleet";
import { ControlCenter } from "@/app/ui/control-center/control-center";

export const dynamic = "force-dynamic";

export default function Home() {
  const snapshot = Effect.runSync(currentFleet.current);
  return <ControlCenter trainCount={snapshot?.trains.length ?? null} />;
}
