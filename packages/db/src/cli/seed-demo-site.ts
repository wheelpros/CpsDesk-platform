import { createDb } from "../client";
import { seedDemoSite } from "../seed/seed-demo-site";

/*
 * Fills a demo site's own database with sample data, once:
 *   SEED_PASSWORD=... node node_modules/@cpsdesk/db/dist/cli/seed-demo-site.js
 * DEMO_SUBDOMAIN (default "demo") and DEMO_NAME (default "CpsDesk") name the site.
 * Never on a real portal's database.
 */
const url = process.env.DATABASE_OWNER_URL;
const password = process.env.SEED_PASSWORD ?? "";
if (!url) {
  console.error("DATABASE_OWNER_URL is not set.");
  process.exit(1);
}
if (password.length < 12) {
  console.error("Set SEED_PASSWORD to the sample accounts' password (12 characters or more).");
  process.exit(1);
}

const site = {
  subdomain: process.env.DEMO_SUBDOMAIN || "demo",
  name: process.env.DEMO_NAME || "CpsDesk",
  password,
};
const { db, pool } = createDb(url, 1);
try {
  await seedDemoSite(db, site);
  console.log(`Seeded ${site.name} at "${site.subdomain}". Sign in as director@beta.test.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
