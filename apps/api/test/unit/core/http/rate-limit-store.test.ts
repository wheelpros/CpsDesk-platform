import type { FastifyRateLimitOptions, FastifyRateLimitStore } from "@fastify/rate-limit";
import { Redis } from "ioredis";
import { afterAll, describe, expect, it } from "vitest";
import { sharedRateLimitStore } from "../../../../src/core/http/rate-limit-store";

/** Points at a port nothing listens on, as during an outage. */
const unreachable = new Redis("redis://127.0.0.1:1", {
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  retryStrategy: () => null,
});
afterAll(() => unreachable.disconnect());

const incr = (store: FastifyRateLimitStore, key: string) =>
  new Promise<number>((resolve, reject) =>
    store.incr(
      key,
      (error, result) => (error ? reject(error) : resolve(result!.current)),
      60_000,
      5,
    ),
  );

describe("rate limits while Redis is down", () => {
  const Store = sharedRateLimitStore(unreachable, "test:");
  const store = new Store({} as FastifyRateLimitOptions);

  it("keep counting in memory", async () => {
    expect(await incr(store, "a")).toBe(1);
    expect(await incr(store, "a")).toBe(2);
    expect(await incr(store, "b")).toBe(1);
  });

  it("keep each route's count apart", async () => {
    const options = { routeInfo: { method: "POST", url: "/x" } };
    const child = store.child(options as unknown as Parameters<typeof store.child>[0]);
    expect(await incr(child, "a")).toBe(1);
  });
});
