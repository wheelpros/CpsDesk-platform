import { expect, it } from "vitest";
import { sql, withTenant, mcpCalls } from "../src";
import { seededDatabase } from "./support/seeded-database";
import { postgresError } from "./support/postgres-error";

const db = seededDatabase();
it("keeps call history append-only and prunes only old rows of the current agency", async () => {
  for (const agencyId of [db.acme, db.beta]) {
    const row = { agencyId, operation: "whoami", outcome: "success", durationMs: 8 };
    await withTenant(db.app.db, agencyId, (tx) =>
      tx.insert(mcpCalls).values([row, { ...row, createdAt: new Date("2001-01-01") }]),
    );
  }
  expect(await postgresError(withTenant(db.app.db, db.acme, (tx) => tx.delete(mcpCalls)))).toMatch(
    /permission denied/,
  );
  expect(
    await postgresError(
      withTenant(db.app.db, db.acme, (tx) => tx.update(mcpCalls).set({ durationMs: 0 })),
    ),
  ).toMatch(/permission denied/);
  await withTenant(db.app.db, db.acme, (tx) => tx.execute(sql`select prune_mcp_calls()`));
  const rows = (id: string) => withTenant(db.app.db, id, (tx) => tx.select().from(mcpCalls));
  expect(await rows(db.acme)).toHaveLength(1);
  expect(await rows(db.beta)).toHaveLength(2);
});
