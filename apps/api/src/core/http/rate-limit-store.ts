import type {
  FastifyRateLimitOptions,
  FastifyRateLimitStore,
  FastifyRateLimitStoreCtor,
} from "@fastify/rate-limit";
import LocalStore from "@fastify/rate-limit/store/LocalStore.js";
import RedisStore from "@fastify/rate-limit/store/RedisStore.js";
import type { Redis } from "ioredis";

type Operation = "incr" | "read" | "decr";
type Args = Parameters<FastifyRateLimitStore["incr"]>;
type RouteOptions = Parameters<FastifyRateLimitStore["child"]>[0];
type CompleteStore = Required<FastifyRateLimitStore>;

/**
 * Counts in Redis, shared by every API instance. While Redis can't be reached
 * each instance counts in its own memory, so an outage loosens the limits
 * instead of removing them.
 */
class SharedOrLocalStore implements FastifyRateLimitStore {
  constructor(
    private readonly shared: CompleteStore,
    private readonly local: CompleteStore,
  ) {}

  incr(...args: Args) {
    this.run("incr", args);
  }

  read(...args: Args) {
    this.run("read", args);
  }

  decr(...args: Args) {
    this.run("decr", args);
  }

  child(options: RouteOptions): FastifyRateLimitStore {
    return new SharedOrLocalStore(
      this.shared.child(options) as CompleteStore,
      this.local.child(options) as CompleteStore,
    );
  }

  private run(operation: Operation, [key, done, timeWindow, max]: Args) {
    const settle: Args[1] = (error, result) =>
      error ? this.local[operation](key, done, timeWindow, max) : done(null, result);
    this.shared[operation](key, settle, timeWindow, max);
  }
}

export function sharedRateLimitStore(redis: Redis, nameSpace: string): FastifyRateLimitStoreCtor {
  return class extends SharedOrLocalStore {
    constructor(_options: FastifyRateLimitOptions) {
      super(new RedisStore(false, false, redis, nameSpace), new LocalStore(false, false));
    }
  };
}
