/*
 * A throwaway PostgreSQL for tests: same image, roles and migrations as
 * production, so row-level security is tested for real. Import it from
 * "@cpsdesk/db/testing" in test code only.
 */
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import pg from "pg";
import { rolesSql } from "./roles";
import { runMigrations } from "./client";

const OWNER_PASSWORD = "owner_test";
const APP_PASSWORD = "app_test";
const DATABASE = "cpsdesk_test";

export const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

export interface TestDatabase {
  container: StartedPostgreSqlContainer;
  /** cps_app: what the API connects as. */
  appUrl: string;
  /** cps_owner: migrations and seeds. */
  ownerUrl: string;
  stop: () => Promise<void>;
}

export async function startTestDatabase(): Promise<TestDatabase> {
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
  await runMigrations(ownerUrl, migrationsFolder);

  return {
    container,
    ownerUrl,
    appUrl: urlFor("cps_app", APP_PASSWORD),
    stop: async () => {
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
