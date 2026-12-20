import { Context, Schema } from "effect";
import { connection, type Connection, type ModelOptions } from "@/app/interfaces/model";

export type Settings = { options: ModelOptions; server?: Connection };
export class ModelSettings extends Context.Service<ModelSettings, Settings>()(
  "pec/intelligence/ModelSettings",
) {}

export const decodeConnection = Schema.decodeUnknownOption(connection);
