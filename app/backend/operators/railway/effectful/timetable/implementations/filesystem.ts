import { readFile, stat } from "node:fs/promises";
import { Schema } from "effect";
import { Timetable } from "../../../pure/timetable-schema.ts";
import type { LoadTimetable } from "../service.ts";
const decode = Schema.decodeUnknownSync(Schema.fromJsonString(Timetable));

// Share one day's parse across lookups. A replacement file gets a new identity.
export function timetableReader(directory: string): LoadTimetable {
  let cached: { key: string; data: Promise<Timetable> } | undefined;
  return async (date) => {
    const path = directory + "/" + date + ".json";
    const file = await stat(path);
    const key = [date, file.ino, file.mtimeMs].join("/");
    if (cached?.key !== key) cached = { key, data: readFile(path, "utf8").then(decode) };
    return cached.data;
  };
}
