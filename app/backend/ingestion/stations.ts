import type { LoadTimetable } from "./timetable";
import type { Station, Call } from "../../interfaces/stations";

type Table = NonNullable<Awaited<ReturnType<LoadTimetable>>>;

export function catalog(table: Table): Station[] {
  return Object.entries(table.stations).map(([code, name]) => ({
    code,
    name,
    point: table.coordinates?.[code],
  }));
}

export function callsAt(table: Table, code: string): Call[] | undefined {
  if (!table.times || !Object.hasOwn(table.stations, code)) return;
  const calls: Call[] = [];
  for (const [key, trips] of Object.entries(table.trips)) {
    trips.forEach((codes, index) => {
      const times = table.times?.[key]?.[index];
      if (times?.length !== codes.length) return;
      const origin = codes[0];
      const destination = codes[codes.length - 1];
      codes.forEach((station, i) => {
        if (station !== code) return;
        const arrival = i === 0 ? "" : times[i][0];
        const departure = i === codes.length - 1 ? "" : times[i][1];
        if (arrival || departure)
          calls.push({
            key,
            origin,
            destination,
            from: table.stations[origin],
            to: table.stations[destination],
            arrival,
            departure,
            unique: trips.length === 1,
            codes,
          });
      });
    });
  }
  return calls;
}
