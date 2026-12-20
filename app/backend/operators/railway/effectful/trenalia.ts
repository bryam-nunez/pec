import { Effect, Schema } from "effect";
import { JourneyCache } from "./cache/service";
import { RequestQueue } from "./queue/service";
import { RailwayError } from "./provider/service";
import { argumentsFor } from "../pure/trenalia";
import { evidence, type TrenaliaInput, type TrenaliaReport } from "../../../../interfaces/trenalia";
export const trenaliaReader = Effect.gen(function* () {
  const queue = yield* RequestQueue;
  const cache = yield* JourneyCache;
  const read = cache.create<typeof evidence.Type>(
    { capacity: 128, freshMs: 30000, maxAgeMs: 30000 },
    () => true,
  );
  function lookup(input: TrenaliaInput): Effect.Effect<TrenaliaReport> {
    if (!argumentsFor(input)) return Effect.succeed({ status: "invalid-parameters" });
    const id = JSON.stringify(input, Object.keys(input).sort());
    const refresh = queue.lookup("chat", "trenalia", id).pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(evidence)),
      Effect.mapError((error) =>
        error instanceof RailwayError ? error : new RailwayError({ reason: "invalid" }),
      ),
    );
    return read(id, refresh).pipe(
      Effect.map(({ data, source, partial, ageMs }) => ({
        status: "available" as const,
        data,
        source,
        partial,
        ageMs,
      })),
      Effect.catch(() => Effect.succeed({ status: "unavailable" } as const)),
    );
  }
  return lookup;
});
