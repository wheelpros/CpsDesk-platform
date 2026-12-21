import type { FastifyRateLimitStore, FastifyRateLimitStoreCtor } from "@fastify/rate-limit";
import type { Redis } from "ioredis";
import { z } from "zod";
import { digest } from "./connections/vault.js";

const count = `
 local used=redis.call('incr',KEYS[1])
 if used==1 then redis.call('expire',KEYS[1],60) end
 return {used,redis.call('pttl',KEYS[1])}`;
const usage = z.tuple([z.number(), z.number()]);

// Requests per minute from one client address. Routes in a group share the budget.
export const publicLimit = 180;
export const limits = {
  mcp: { groupId: "mcp", max: 300 },
  oauth: { groupId: "oauth", max: 90 },
};

async function hit(redis: Redis, group: string, key: string) {
  const reply = await redis.eval(count, 1, "connect:limit:" + group + ":" + digest(key));
  const [current, ttl] = usage.parse(reply);
  return { current, ttl };
}

export async function allowed(redis: Redis, group: string, key: string, maximum: number) {
  return (await hit(redis, group, key)).current <= maximum;
}

// The plugin's own Redis store counts every route apart, even within one groupId.
// Its key already holds the address and group, so one store can serve all routes.
export function sharedStore(redis: Redis): FastifyRateLimitStoreCtor {
  return class implements FastifyRateLimitStore {
    incr(key: string, done: Parameters<FastifyRateLimitStore["incr"]>[1]) {
      hit(redis, "source", key).then(
        (result) => done(null, result),
        (error: Error) => done(error),
      );
    }
    child() {
      return this;
    }
  };
}
