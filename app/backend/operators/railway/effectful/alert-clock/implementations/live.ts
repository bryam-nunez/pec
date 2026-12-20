import { Clock, Effect } from "effect";
import { AlertClock } from "../service";
export const alertClock = AlertClock.of({ now: Clock.currentTimeMillis, wait: Effect.sleep });
