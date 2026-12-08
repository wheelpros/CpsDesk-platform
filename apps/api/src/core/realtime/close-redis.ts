import type { Redis } from "ioredis";

/**
 * Ends a connection on shutdown. quit() waits for pending replies, but fails
 * when the connection is already closing; then there is nothing left to wait for.
 */
export async function closeRedis(redis: Redis): Promise<void> {
  try {
    await redis.quit();
  } catch {
    redis.disconnect();
  }
}
