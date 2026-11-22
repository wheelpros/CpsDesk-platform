import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createApp } from "./app";
import { loadConfig } from "./config";

// Local development reads the repo's .env; deployed containers get real environment variables.
const LOCAL_ENV_FILE = resolve(__dirname, "../../../.env");

async function main() {
  if (existsSync(LOCAL_ENV_FILE)) process.loadEnvFile(LOCAL_ENV_FILE);
  const config = loadConfig();
  const app = await createApp(config);
  await app.listen(config.API_PORT, "0.0.0.0");
}

void main();
