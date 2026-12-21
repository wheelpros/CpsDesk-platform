import { readFile } from "node:fs/promises";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import pg from "pg";

export async function database() {
  const container = await new PostgreSqlContainer("postgres:17-alpine").start();
  const owner = new pg.Pool({ connectionString: container.getConnectionUri() });
  await owner.query("CREATE ROLE connect_app LOGIN PASSWORD 'fixture'");
  for (const file of ["001_registry", "002_connections"]) {
    await owner.query(
      await readFile(new URL("../../sql/" + file + ".sql", import.meta.url), "utf8"),
    );
  }
  const url = new URL(container.getConnectionUri());
  url.username = "connect_app";
  url.password = "fixture";
  const pool = new pg.Pool({ connectionString: url.toString() });
  return {
    pool,
    owner,
    close: async () => {
      await pool.end();
      await owner.end();
      await container.stop();
    },
  };
}
