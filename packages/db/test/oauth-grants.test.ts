import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { withTenant } from "../src/client";
import { oauthGrants, sessions, users } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

async function sessionIn(agencyId: string) {
  return withTenant(db.app.db, agencyId, async (tx) => {
    const [staff] = await tx.select().from(users).where(eq(users.kind, "staff")).limit(1);
    const [row] = await tx
      .insert(sessions)
      .values({
        agencyId,
        userId: staff!.id,
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60000),
      })
      .returning();
    return row!.id;
  });
}

function insertGrant(agencyId: string, sessionId: string, providerHash: string) {
  return withTenant(db.app.db, agencyId, (tx) =>
    tx
      .insert(oauthGrants)
      .values({
        agencyId,
        sessionId,
        providerHash,
        applicationId: "cpsdesk-claude",
        consent: { version: 1, approved: { whoami: [] } },
        expiresAt: new Date(Date.now() + 60000),
      })
      .returning(),
  );
}

it("isolates identical provider digests and rejects another agency's session", async () => {
  const acme = await sessionIn(db.acme);
  const beta = await sessionIn(db.beta);
  const hash = "a".repeat(64);
  await expect(postgresError(insertGrant(db.acme, beta, hash))).resolves.toMatch(
    /oauth_grants_session_fk/,
  );
  const [grant] = await insertGrant(db.acme, acme, hash);
  await insertGrant(db.beta, beta, hash);
  await expect(postgresError(insertGrant(db.acme, acme, hash))).resolves.toMatch(
    /oauth_grants_provider_key/,
  );
  const visible = await withTenant(db.app.db, db.beta, (tx) =>
    tx.select().from(oauthGrants).where(eq(oauthGrants.id, grant!.id)),
  );
  expect(visible).toEqual([]);
  expect(await db.app.db.select().from(oauthGrants)).toEqual([]);
});

it("allows one-way revocation but no consent edits, reactivation or deletion", async () => {
  const session = await sessionIn(db.acme);
  const [grant] = await insertGrant(db.acme, session, "b".repeat(64));
  const target = eq(oauthGrants.id, grant!.id);
  const change = (values: Partial<typeof oauthGrants.$inferInsert>) =>
    withTenant(db.app.db, db.acme, (tx) =>
      tx.update(oauthGrants).set(values).where(target).returning(),
    );
  expect(await postgresError(change({ consent: {} }))).toMatch(/permission denied/);
  expect(await change({ revokedAt: new Date() })).toHaveLength(1);
  expect(await change({ revokedAt: null })).toEqual([]);
  const remove = withTenant(db.app.db, db.acme, (tx) => tx.delete(oauthGrants).where(target));
  expect(await postgresError(remove)).toMatch(/permission denied/);
});
