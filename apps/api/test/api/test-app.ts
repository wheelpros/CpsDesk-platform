/*
 * One running API on a fresh Postgres (and optionally Redis) per test file,
 * seeded with the two demo agencies.
 */
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { RedisContainer, type StartedRedisContainer } from "@testcontainers/redis";
import { createDb, seedDemo } from "@cpsdesk/db";
import { startTestDatabase, type TestDatabase } from "@cpsdesk/db/testing";
import { createApp } from "../../src/app";
import type { AppConfig } from "../../src/config";

const BASE_DOMAIN = "cpsdesk.test";
export const hostOf = (subdomain: string) => `${subdomain}.${BASE_DOMAIN}`;

export interface TestApp {
  app: NestFastifyApplication;
  database: TestDatabase;
  config: AppConfig;
  close: () => Promise<void>;
}

export async function startTestApp(
  options: { redis?: boolean; rateLimitPerMinute?: number } = {},
): Promise<TestApp> {
  const database = await startTestDatabase();
  const owner = createDb(database.ownerUrl, 1);
  await seedDemo(owner.db);
  await owner.pool.end();

  const redis: StartedRedisContainer | undefined = options.redis
    ? await new RedisContainer("redis:8-alpine").start()
    : undefined;

  const config: AppConfig = {
    NODE_ENV: "test",
    DATABASE_URL: database.appUrl,
    REDIS_URL: redis?.getConnectionUrl(),
    BASE_DOMAIN,
    API_PORT: 0,
    RATE_LIMIT_PER_MINUTE: options.rateLimitPerMinute ?? 10_000,
    LOG_LEVEL: "silent",
    TRUST_PROXY: false,
  };
  const app = await createApp(config);

  return {
    app,
    database,
    config,
    close: async () => {
      await app.close();
      await redis?.stop();
      await database.stop();
    },
  };
}
