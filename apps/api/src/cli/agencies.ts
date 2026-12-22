import "reflect-metadata";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadConfig } from "../config";
import type { Command } from "./agencies/command";
import { statusCommands } from "./agencies/change-status";
import { create } from "./agencies/create";
import { list } from "./agencies/list";
import { rename } from "./agencies/rename";
import { resetTwoStepCommand } from "./agencies/reset-two-step";

/*
 * Opens and manages agencies from inside the API container:
 *   node dist/cli/agencies.js <command> [options]
 * Needs DATABASE_OWNER_URL and the API's usual environment.
 */
const LOCAL_ENV_FILE = resolve(__dirname, "../../../../.env");

const COMMANDS: Record<string, Command> = {
  create,
  list,
  rename,
  "reset-two-step": resetTwoStepCommand,
  ...statusCommands,
};

const USAGE = [
  "node dist/cli/agencies.js <command>",
  ...Object.values(COMMANDS).map(({ usage }) => `  ${usage}`),
].join("\n\n");

async function main() {
  const [name = "", ...argv] = process.argv.slice(2);
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined;
  if (!command) throw new Error(USAGE);

  if (existsSync(LOCAL_ENV_FILE)) process.loadEnvFile(LOCAL_ENV_FILE);
  const ownerUrl = process.env.DATABASE_OWNER_URL;
  if (!ownerUrl) throw new Error("DATABASE_OWNER_URL is not set.");

  const { lines, isComplete } = await command.run(argv, { config: loadConfig(), ownerUrl });
  console.log(lines.join("\n"));
  if (!isComplete) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
