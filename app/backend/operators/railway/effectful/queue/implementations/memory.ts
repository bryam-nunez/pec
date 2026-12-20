import { operations } from "../../operations.ts";
import { Cause, Clock, Metric, Deferred, Effect, Exit, Option } from "effect";
import {
  type Endpoint,
  type Lookup,
  RailwayError,
  RailwayProvider,
} from "../../provider/service.ts";
import type { Caller } from "../service.ts";

type Request = { endpoint: Endpoint; id: string; key: string };
type Job = Request & {
  result: Deferred.Deferred<unknown, RailwayError>;
  passengers: number;
  callers: number;
  retried: boolean;
  queuedAt: number;
};

// Local limits, deliberately below the provider ceiling. One active lookup at a time.
const spacing = {
  trenalia: 3000,
  punctuality: 1000,
  alerts: 20000,
  global: 100,
  route: 200,
  stops: 200,
};
const capacity = { passenger: 64, chat: 56 };
const passengerTurns = 3;

class RailwayQueue {
  readonly now = Clock.currentTimeMillis;
  // Insertion order gives FIFO within a priority. The key also covers the active request.
  private readonly jobs = new Map<string, Job>();
  private readonly nextStart = {
    trenalia: 0,
    punctuality: 0,
    alerts: 0,
    global: 0,
    route: 0,
    stops: 0,
  };
  private running = false;
  private turns = 0;

  private readonly request: Lookup;

  constructor(request: Lookup) {
    this.request = request;
  }

  lookup(caller: Caller, endpoint: Endpoint, id: string): Effect.Effect<unknown, RailwayError> {
    if (endpoint === "trenalia" ? id.length > 512 : !/^[\w-]+$/.test(id))
      return Effect.fail(new RailwayError({ reason: "invalid" }));
    const request = { endpoint, id, key: `${endpoint}/${id}` };
    return Effect.acquireUseRelease(
      this.join(caller, request),
      (job) => Deferred.await(job.result),
      (job) => this.leave(caller, job),
    ).pipe(
      Effect.timeoutOrElse({
        duration: "15 seconds",
        orElse: () => Effect.fail(new RailwayError({ reason: "timeout" })),
      }),
    );
  }

  private join(caller: Caller, request: Request): Effect.Effect<Job, RailwayError> {
    return Effect.gen({ self: this }, function* () {
      const result = yield* Deferred.make<unknown, RailwayError>();
      const existing = this.jobs.get(request.key);
      if (!existing && this.jobs.size >= capacity[caller]) {
        return yield* new RailwayError({ reason: "busy" });
      }
      const job = existing ?? {
        ...request,
        result,
        queuedAt: yield* Clock.currentTimeMillis,
        passengers: 0,
        callers: 0,
        retried: false,
      };
      job.callers++;
      if (caller === "passenger") job.passengers++;
      this.jobs.set(job.key, job);
      yield* Metric.update(operations.jobs, this.jobs.size);
      if (existing) yield* Metric.update(operations.joined, 1);
      if (!this.running) {
        this.running = true;
        // The worker belongs to all callers and exits as soon as the queue empties.
        yield* Effect.forkDetach(this.drain());
      }
      return job;
    });
  }

  private leave(caller: Caller, job: Job): Effect.Effect<void> {
    return Effect.gen({ self: this }, function* () {
      job.callers--;
      if (caller === "passenger") job.passengers--;
      if (job.callers || this.jobs.get(job.key) !== job) return;
      this.jobs.delete(job.key);
      yield* Metric.update(operations.jobs, this.jobs.size);
      yield* Deferred.interrupt(job.result);
    });
  }

  private pick(ready: Job[]): Job {
    const passenger = ready.find((job) => job.passengers > 0);
    const chat = ready.find((job) => job.passengers === 0);
    if (passenger && chat && this.turns < passengerTurns) {
      this.turns++;
      return passenger;
    }
    this.turns = 0;
    return chat ?? ready[0];
  }

  private drain(): Effect.Effect<void> {
    return Effect.gen({ self: this }, function* () {
      while (this.jobs.size) {
        const now = yield* Clock.currentTimeMillis;
        const jobs = [...this.jobs.values()];
        if (!jobs.length) break;
        const ready = jobs.filter((job) => this.nextStart[job.endpoint] <= now);
        if (now < this.nextStart.global || !ready.length) {
          // Choose the next caller only after the budget opens, so a new passenger can go first.
          const earliest = Math.min(...jobs.map((job) => this.nextStart[job.endpoint]));
          const wait = Math.max(earliest, this.nextStart.global) - now;
          yield* Deferred.await(jobs[0].result).pipe(Effect.timeoutOption(wait), Effect.exit);
          continue;
        }
        const job = this.pick(ready);
        this.nextStart.global = now + spacing.global;
        this.nextStart[job.endpoint] = now + spacing[job.endpoint];
        yield* Metric.update(operations.wait, now - job.queuedAt);
        yield* this.dispatch(job);
      }
      this.running = false;
    });
  }

  private dispatch(job: Job): Effect.Effect<void> {
    return Effect.gen({ self: this }, function* () {
      const request = Effect.suspend(() => this.request(job.endpoint, job.id)).pipe(
        Effect.timeoutOrElse({
          duration: "5 seconds",
          orElse: () => Effect.fail(new RailwayError({ reason: "timeout" })),
        }),
        Effect.trackDuration(operations.provider),
      );
      // Interrupt the upstream request when its last listener leaves.
      const exit = yield* Effect.exit(Effect.raceFirst(request, Deferred.await(job.result)));
      const error = Exit.isFailure(exit)
        ? Option.getOrUndefined(Cause.findErrorOption(exit.cause))
        : undefined;
      if (error) yield* Metric.update(operations.errors, 1);
      if (error?.retryAfterMs) {
        const retryAt = (yield* Clock.currentTimeMillis) + error.retryAfterMs;
        if (job.endpoint === "trenalia")
          this.nextStart.trenalia = Math.max(this.nextStart.trenalia, retryAt);
        else this.nextStart.global = retryAt;
        if (!job.retried) {
          job.retried = true;
          job.queuedAt = yield* Clock.currentTimeMillis;
          yield* Metric.update(operations.retries, 1);
          return;
        }
      }
      if (this.jobs.get(job.key) === job) this.jobs.delete(job.key);
      yield* Metric.update(operations.jobs, this.jobs.size);
      yield* Deferred.done(job.result, exit);
    });
  }
}

export const memoryQueue = Effect.map(RailwayProvider, ({ request }) => new RailwayQueue(request));
