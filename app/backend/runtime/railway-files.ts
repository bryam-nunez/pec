import { Layer } from "effect";
import { timetableReader } from "../operators/railway/effectful/timetable/implementations/filesystem.ts";
import { TimetableStore } from "../operators/railway/effectful/timetable/service.ts";
import { loadGraph } from "../operators/railway/effectful/track-network/implementations/filesystem.ts";
import { TrackNetwork } from "../operators/railway/effectful/track-network/service.ts";

export { loadGraph };
export const loadTimetable = timetableReader("timetables");
export const timetableLayer = Layer.succeed(TimetableStore, { load: loadTimetable });
export const trackLayer = Layer.succeed(TrackNetwork, { load: loadGraph });
