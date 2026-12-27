import { setTimeout as delay } from "node:timers/promises";
import { Logger } from "@nestjs/common";
import { createDb } from "@cpsdesk/db";
import type { AppConfig } from "../../../config";
import { DemoKeeper } from "./demo-keeper";
import { createKeeperApp, keeperConfig } from "./keeper-app";
import { KeeperPulse } from "./keeper-pulse";

const ROUND_EVERY_MS = 3_000;
/** One connection holds the keeper's lock while the other works. */
const CONNECTIONS = 2;

/** Runs until the process is stopped. A copy it was in the middle of is started over next time. */
export async function startKeeper(siteConfig: AppConfig, ownerUrl: string): Promise<never> {
  const config = keeperConfig(siteConfig);
  const app = await createKeeperApp(config);
  const logger = new Logger("DemoKeeper");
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
