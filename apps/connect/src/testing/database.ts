import { readFile } from "node:fs/promises";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import pg from "pg";

const scripts = ["001_registry", "002_connections", "003_sliding_expiry"];

export const script = (name: string) =>
  readFile(new URL("../../sql/" + name + ".sql", import.meta.url), "utf8");

export async function database(applied = scripts) {
  const container = await new PostgreSqlContainer("postgres:17-alpine").start();
  const connectionsClosed: Promise<void>[] = [];
  function createPool(connectionString: string) {
    const pool = new pg.Pool({ connectionString });
    pool.on("connect", (client) => {
      connectionsClosed.push(new Promise<void>((resolve) => client.once("end", resolve)));
    });
    return pool;
  }

  const owner = createPool(container.getConnectionUri());
  await owner.query("CREATE ROLE connect_app LOGIN PASSWORD 'fixture'");
  for (const name of applied) await owner.query(await script(name));
  const url = new URL(container.getConnectionUri());
  url.username = "connect_app";
  url.password = "fixture";
  const pool = createPool(url.toString());
  return {
    pool,
    owner,
    close: async () => {
      await Promise.all([pool.end(), owner.end()]);
      // pg-pool can finish draining before idle clients finish closing their sockets.
      await Promise.all(connectionsClosed);
      await container.stop();
    },
  };
}
