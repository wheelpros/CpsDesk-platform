import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { Logger } from "@nestjs/common";
import { createApp } from "./app";
import { loadConfig, type AppConfig } from "./config";

// Local development reads the repo's .env; deployed containers get real environment variables.
const LOCAL_ENV_FILE = resolve(__dirname, "../../../.env");

async function main() {
  if (existsSync(LOCAL_ENV_FILE)) process.loadEnvFile(LOCAL_ENV_FILE);
  const config = loadConfig();
  const app = await createApp(config);
  await app.listen(config.API_PORT, "0.0.0.0");
  warnAboutOwnerLogin(config);
}

/** The owner's database login skips row-level security, so a running API should never hold it. */
function warnAboutOwnerLogin(config: AppConfig) {
  if (config.NODE_ENV !== "production" || !process.env.DATABASE_OWNER_URL) return;
  new Logger("Startup").warn(
    { event: "owner_login_exposed" },
    "DATABASE_OWNER_URL is in the API's environment. Pass it to the migration command alone.",
  );
}

void main();
