import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { createApp } from "../../../app";
import type { AppOptions } from "../../../app.module";
import type { AppConfig } from "../../../config";
import { SilentMailer } from "../../../showcase/silent-mailer";
import { IdleJobs } from "./idle-jobs";

export function keeperConfig(config: AppConfig): AppConfig {
  if (!config.DEMO_LINKS) throw new Error("DEMO_LINKS is off: this site gives out no demos.");
  return {
    ...config,
    // A visitor's limits aren't for the one who fills the copy.
    DEMO_LINKS: false,
    REDIS_URL: undefined,
    MCP_PILOT: false,
    // It signs in and writes far faster than a person.
    RATE_LIMIT_PER_MINUTE: 100_000,
    SIGN_IN_ATTEMPTS_PER_15_MIN: 100_000,
  };
}

/** The API the keeper fills copies through: it sends nothing, queues nothing and listens nowhere. */
export async function createKeeperApp(
  config: AppConfig,
  options: AppOptions = {},
): Promise<NestFastifyApplication> {
  const app = await createApp(config, {
    mailer: new SilentMailer(),
    delayedJobs: new IdleJobs(),
    ...options,
  });
  // Listening does this for the API. Until then Nest keeps every line in memory and prints none.
  app.flushLogs();
  return app;
}
