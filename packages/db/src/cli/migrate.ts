import { fileURLToPath } from "node:url";
import { runMigrations } from "../client";

const url = process.env.DATABASE_OWNER_URL;
if (!url) {
  console.error("DATABASE_OWNER_URL is not set (see .env.example).");
  process.exit(1);
}

await runMigrations(url, fileURLToPath(new URL("../../drizzle", import.meta.url)));
console.log("Migrations applied.");
