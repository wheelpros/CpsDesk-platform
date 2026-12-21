import type { Redis } from "ioredis";
import { digest } from "./vault.js";

const count = `
 local used=redis.call('incr',KEYS[1])
 if used==1 then redis.call('expire',KEYS[1],60) end
 return used`;

export async function allowed(redis: Redis, group: string, key: string, maximum: number) {
  const value = await redis.eval(count, 1, "connect:limit:" + group + ":" + digest(key));
  return typeof value === "number" && value <= maximum;
}
