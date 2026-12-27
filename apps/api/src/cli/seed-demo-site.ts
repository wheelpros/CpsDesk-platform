import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createDb, resetDemoSite, sampleSets, seedDemoSite } from "@cpsdesk/db";
import { createApp } from "../app";
import { loadConfig } from "../config";
import { seedShowcase } from "../showcase/seed-showcase";
import { SilentMailer } from "../showcase/silent-mailer";

/*
 * Fills a demo site's own database with the showcase, once:
 *   SEED_PASSWORD=... node dist/cli/seed-demo-site.js
 * DEMO_SUBDOMAIN (default "demo") and DEMO_NAME (default "CpsDesk") name the
 * site. DEMO_RESET=yes empties the database first, to start the demo over.
 * Needs DATABASE_OWNER_URL and DEMO_MODE=true; never on a real portal.
 */
const LOCAL_ENV_FILE = resolve(__dirname, "../../../../.env");

async function main() {
  if (existsSync(LOCAL_ENV_FILE)) process.loadEnvFile(LOCAL_ENV_FILE);
  const ownerUrl = required("DATABASE_OWNER_URL");
  const password = process.env.SEED_PASSWORD ?? "";
  if (password.length < 12) throw new Error("Set SEED_PASSWORD (12 characters or more).");
  const config = {
    ...loadConfig(),
    // The seed signs in and writes far faster than a person.
    RATE_LIMIT_PER_MINUTE: 100_000,
    SIGN_IN_ATTEMPTS_PER_15_MIN: 100_000,
  };
  if (!config.DEMO_MODE) throw new Error("DEMO_MODE is off: this is not a demo site.");

  const site = {
    subdomain: process.env.DEMO_SUBDOMAIN || "demo",
    name: process.env.DEMO_NAME || "CpsDesk",
    password,
  };
  const { db, pool } = createDb(ownerUrl, 1);
  try {
    if (process.env.DEMO_RESET === "yes") await resetDemoSite(db, site.subdomain);
    await seedDemoSite(db, site);
  } finally {
    await pool.end();
  }

  const app = await createApp(config, { mailer: new SilentMailer() });
  try {
    const host = `${site.subdomain}.${config.BASE_DOMAIN}`;
    const { marketing_agency: sample } = sampleSets;
    await seedShowcase(app, { host, password, sample }, console.log);
  } finally {
    await app.close();
  }
  console.log(`Seeded ${site.name} at "${site.subdomain}". Sign in as director@demo.test.`);
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
