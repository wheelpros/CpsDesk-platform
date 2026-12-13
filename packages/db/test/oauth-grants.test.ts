import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { withTenant } from "../src/client";
import { oauthGrants } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";
import { insertGrant, sessionIn } from "./support/oauth-grants";

const db = seededDatabase();

it("isolates identical provider digests and rejects another agency's session", async () => {
  const acme = await sessionIn(db, db.acme);
  const beta = await sessionIn(db, db.beta);
  const hash = "a".repeat(64);
  await expect(postgresError(insertGrant(db, db.acme, beta, hash))).resolves.toMatch(
    /oauth_grants_session_fk/,
  );
  const [grant] = await insertGrant(db, db.acme, acme, hash);
  await insertGrant(db, db.beta, beta, hash);
  await expect(postgresError(insertGrant(db, db.acme, acme, hash))).resolves.toMatch(
    /oauth_grants_provider_key/,
  );
  const visible = await withTenant(db.app.db, db.beta, (tx) =>
    tx.select().from(oauthGrants).where(eq(oauthGrants.id, grant!.id)),
  );
  expect(visible).toEqual([]);
  expect(await db.app.db.select().from(oauthGrants)).toEqual([]);
});

it("allows one-way revocation but no consent edits, reactivation or deletion", async () => {
  const session = await sessionIn(db, db.acme);
  const [grant] = await insertGrant(db, db.acme, session, "b".repeat(64));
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
