import { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { expect, it, vi } from "vitest";
import { database } from "../src/testing/database.js";

it("closes every gateway and owner connection before stopping PostgreSQL", async () => {
  const db = await database();
  const stop = vi.spyOn(StartedPostgreSqlContainer.prototype, "stop");
  try {
    const ended = await Promise.all(
      [db.owner, db.pool, db.pool, db.pool].map(async (pool) => {
        const client = await pool.connect();
        const end = vi.fn();
        client.once("end", end);
        client.release();
        return end;
      }),
    );
    await db.close();
    expect(stop).toHaveBeenCalledOnce();
    for (const end of ended) expect(end).toHaveBeenCalledBefore(stop);
  } finally {
    stop.mockRestore();
  }
});
