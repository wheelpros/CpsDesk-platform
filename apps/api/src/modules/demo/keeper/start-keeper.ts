import { setTimeout as delay } from "node:timers/promises";
import { Logger } from "@nestjs/common";
import { createDb } from "@cpsdesk/db";
import { createApp } from "../../../app";
import type { AppConfig } from "../../../config";
import { SilentMailer } from "../../../showcase/silent-mailer";
import { DemoKeeper } from "./demo-keeper";
import { IdleJobs } from "./idle-jobs";
import { KeeperPulse } from "./keeper-pulse";

const ROUND_EVERY_MS = 3_000;
/** One connection holds the keeper's lock while the other works. */
const CONNECTIONS = 2;

/** The API the keeper fills copies through: it sends nothing, queues nothing and listens nowhere. */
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

/** Runs until the process is stopped. A copy it was in the middle of is started over next time. */
export async function startKeeper(siteConfig: AppConfig, ownerUrl: string): Promise<never> {
  const config = keeperConfig(siteConfig);
  const logger = new Logger("DemoKeeper");
  const app = await createApp(config, { mailer: new SilentMailer(), delayedJobs: new IdleJobs() });
  const { db } = createDb(ownerUrl, CONNECTIONS);
  const keeper = new DemoKeeper(db, app, config);
  const pulse = new KeeperPulse();
  await pulse.listen(config.API_PORT);
  logger.log("Looking after the private demos");
  for (;;) {
    try {
      await keeper.work();
      pulse.beat();
    } catch (error) {
      logger.error({ err: error }, "A round failed");
    }
    await delay(ROUND_EVERY_MS);
  }
}
