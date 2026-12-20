import { Context } from "effect";

export class FleetSettings extends Context.Service<
  FleetSettings,
  {
    readonly recording: string | undefined;
    readonly serving: boolean;
    readonly skipFleet: boolean;
  }
>()("pec/ingestion/FleetSettings") {}
