import { serving } from "./app/backend/runtime/settings";
import { startFleet } from "./app/backend/runtime/fleet-source";

export function register(): void {
  startFleet();
}

// Production loads the server entry before dispatching its first request.
if (serving) register();
