import { Context } from "effect";
import type { Timetable } from "../../pure/timetable-schema.ts";
export type LoadTimetable = (date: string) => Promise<Timetable | undefined>;
export class TimetableStore extends Context.Service<
  TimetableStore,
  { readonly load: LoadTimetable }
>()("pec/railway/TimetableStore") {}
