import { Logger, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import { closeRedis } from "./close-redis";
import { PresenceTracker, presenceKey } from "./presence";

/** A crashed node's streams stop counting once their heartbeats stop. */
const TTL_SECONDS = 90;
const keyOf = (agencyId: string, userId: string) =>
  `cpsdesk:online:${presenceKey(agencyId, userId)}`;

/** Counts each person's open streams across every API node. */
export class RedisPresenceTracker extends PresenceTracker implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(url: string) {
    super();
    this.redis = new Redis(url, { maxRetriesPerRequest: 1 });
    const logger = new Logger(RedisPresenceTracker.name);
    this.redis.on("error", (error) => logger.warn({ err: error }, "Presence lost Redis"));
  }

  async connect(agencyId: string, userId: string): Promise<boolean> {
    const key = keyOf(agencyId, userId);
    const count = await this.redis.incr(key);
    await this.redis.expire(key, TTL_SECONDS);
    return count === 1;
  }

  async disconnect(agencyId: string, userId: string): Promise<boolean> {
    const key = keyOf(agencyId, userId);
    const count = await this.redis.decr(key);
    if (count > 0) return false;
    await this.redis.del(key);
    return true;
  }

  async refresh(agencyId: string, userId: string): Promise<void> {
    await this.redis.expire(keyOf(agencyId, userId), TTL_SECONDS);
  }

  async onlineAmong(agencyId: string, userIds: readonly string[]): Promise<Set<string>> {
    if (userIds.length === 0) return new Set();
    const counts = await this.redis.mget(userIds.map((id) => keyOf(agencyId, id)));
    return new Set(userIds.filter((_, i) => Number(counts[i] ?? 0) > 0));
  }

  async onModuleDestroy(): Promise<void> {
    await closeRedis(this.redis);
  }
}
