import { expect, it } from "vitest";
import { sql, withTenant, mcpCalls, mcpConfirmations } from "../src";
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

it("only public answers can use a visitor proof instead of a person and grant", async () => {
  const agencyId = db.acme;
  const submission = {
    agencyId,
    id: crypto.randomUUID(),
    operation: "submit_inquiry_response",
    codeHash: "c".repeat(64),
    summaryHash: "a".repeat(64),
    visitorHash: "b".repeat(64),
    details: {},
    expiresAt: new Date(Date.now() + 600000),
  };
  for (const change of [
    { operation: "save_my_client_note" },
    { visitorHash: null },
    { userId: crypto.randomUUID() },
    { grantHash: "d".repeat(64) },
  ]) {
    const invalid = withTenant(db.app.db, agencyId, (tx) =>
      tx.insert(mcpConfirmations).values({ ...submission, ...change }),
    );
    expect(await postgresError(invalid)).toMatch(/mcp_confirmations_identity/);
  }
  await withTenant(db.app.db, agencyId, (tx) => tx.insert(mcpConfirmations).values(submission));
  expect(await db.app.db.select().from(mcpConfirmations)).toEqual([]);
  const read = (id: string) =>
    withTenant(db.app.db, id, (tx) => tx.select().from(mcpConfirmations));
  expect(await read(db.beta)).toEqual([]);
  expect(await read(db.acme)).toMatchObject([submission]);
});
