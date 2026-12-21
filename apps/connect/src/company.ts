import pg from "pg";
import { Registry } from "./companies/registry.repository.js";

const url = process.env.CONNECT_OWNER_URL;
if (!url) throw new Error("Set CONNECT_OWNER_URL for the operator command.");
const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  await new Registry(pool).manage(process.argv.slice(2));
  console.log("Company registry updated.");
} catch {
  console.error(
    "No change. Check the database, unique host and company status. Use add <slug> <host> <name>, disable <slug>, enable <slug> or remove <disabled-slug>.",
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
