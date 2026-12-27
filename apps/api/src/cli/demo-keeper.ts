import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadConfig } from "../config";
import { startKeeper } from "../modules/demo/keeper/start-keeper";

/*
 * Makes and deletes the private demos of a demo site, for as long as it runs:
 *   node dist/cli/demo-keeper.js
 * Needs the API's own variables, DATABASE_OWNER_URL, DEMO_MODE and DEMO_LINKS.
 * It refuses to start anywhere else, a real portal above all.
 */
const LOCAL_ENV_FILE = resolve(__dirname, "../../../../.env");

async function main() {
  if (existsSync(LOCAL_ENV_FILE)) process.loadEnvFile(LOCAL_ENV_FILE);
  const ownerUrl = process.env.DATABASE_OWNER_URL;
  if (!ownerUrl) throw new Error("DATABASE_OWNER_URL is not set.");
  await startKeeper(loadConfig(), ownerUrl);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
