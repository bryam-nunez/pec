import { DateTime, Option, Schema, SchemaTransformation } from "effect";
import { Sse } from "effect/encoding";
import { FleetSnapshot, TrainPosition } from "../../../../interfaces/fleet.ts";

const decodeSnapshot = Schema.decodeUnknownSync(FleetSnapshot);

// Never interpret a provider timestamp in the recorder's local timezone.
const timestamp = Schema.String.check(
  Schema.isPattern(/T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/),
).pipe(Schema.decodeTo(Schema.DateTimeUtcFromString));

// The provider sometimes sends an empty station code for an unknown stop.
const stationCode = Schema.optionalKey(Schema.String).pipe(
  Schema.decodeTo(
    TrainPosition.fields.destinationCode,
    SchemaTransformation.transformOptional<string, string>({
      decode: Option.filter((code: string) => code.trim().length > 0),
      encode: (code) => code,
    }),
  ),
);

const report = Schema.Struct({
  ...TrainPosition.fields,
  originCode: stationCode,
  destinationCode: stationCode,
  nextStationCode: stationCode,
  observedAt: timestamp,
}).pipe(Schema.encodeKeys({ observedAt: "timestamp" }));

const decode = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      updatedAt: timestamp,
      trains: Schema.Array(report),
    }),
  ),
);

export function fleetParser(save: (snapshot: FleetSnapshot) => void): (chunk: string) => void {
  const parser = Sse.makeParser((event) => {
    if (event._tag !== "Event" || event.event !== "fleet") return;
    const fleet = decode(event.data);
    save(
      decodeSnapshot({
        updatedAt: DateTime.formatIso(fleet.updatedAt),
        trains: fleet.trains.map((train) => ({
          ...train,
          observedAt: DateTime.formatIso(train.observedAt),
        })),
      }),
    );
  });
  return (chunk: string) => {
    const error = parser.feed(chunk);
    if (error) throw error;
  };
}
