/*
 * A throwaway PostgreSQL for tests: same image, roles and migrations as
 * production, so row-level security is tested for real. Import it from
 * "@cpsdesk/db/testing" in test code only.
 */
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import pg from "pg";
import { rolesSql } from "./roles";
import { runMigrations } from "./client";

export { agencyRows } from "./testing/agency-rows";

const OWNER_PASSWORD = "owner_test";
const APP_PASSWORD = "app_test";
const DATABASE = "cpsdesk_test";
const CLOSE_POLL_MS = 20;
const CLOSE_ATTEMPTS = 100;

export const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

export interface TestDatabase {
  container: StartedPostgreSqlContainer;
  /** cps_app: what the API connects as. */
  appUrl: string;
  /** cps_owner: migrations and seeds. */
  ownerUrl: string;
  stop: () => Promise<void>;
}

export async function startTestDatabase(folder = migrationsFolder): Promise<TestDatabase> {
  const container = await new PostgreSqlContainer("postgres:17-alpine")
    .withDatabase(DATABASE)
    .start();
  await createRoles(container.getConnectionUri());

  const urlFor = (user: string, password: string) => {
    const url = new URL(container.getConnectionUri());
    url.username = user;
    url.password = password;
    return url.toString();
  };
  const ownerUrl = urlFor("cps_owner", OWNER_PASSWORD);
  await runMigrations(ownerUrl, folder);

  return {
    container,
    ownerUrl,
    appUrl: urlFor("cps_app", APP_PASSWORD),
    stop: async () => {
      await connectionsClosed(container.getConnectionUri());
      await container.stop();
    },
  };
}

async function createRoles(superuserUrl: string) {
  const client = new pg.Client({ connectionString: superuserUrl });
  await client.connect();
  try {
    await client.query(rolesSql(DATABASE, OWNER_PASSWORD, APP_PASSWORD));
  } finally {
    await client.end();
  }
}

/**
 * A pool's end() can return before its sockets close. A server stopped in that
 * gap kills the connection, and the error has nobody left to handle it.
 */
async function connectionsClosed(superuserUrl: string) {
  const client = new pg.Client({ connectionString: superuserUrl });
  await client.connect();
  try {
    for (let attempt = 0; attempt < CLOSE_ATTEMPTS; attempt++) {
      const { rowCount } = await client.query(
        "select 1 from pg_stat_activity where datname = $1 and pid <> pg_backend_pid()",
        [DATABASE],
      );
      if (!rowCount) return;
      await delay(CLOSE_POLL_MS);
    }
  } finally {
    await client.end();
  }
}
