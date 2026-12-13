import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { withTenant } from "../src/client";
import { agencies, connectedAppPolicies as policies, oauthGrants } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";
import { insertGrant, sessionIn } from "./support/oauth-grants";

const db = seededDatabase();

const open = { staffEnabled: true, revision: 1, applications: {} };

function addPolicy(agencyId: string, owner = agencyId) {
  return withTenant(db.app.db, agencyId, (tx) =>
    tx
      .insert(policies)
      .values({ agencyId: owner, ...open })
      .returning(),
  );
}

it("keeps one policy per agency, invisible to the others and never deleted", async () => {
  await addPolicy(db.acme);
  expect(await postgresError(addPolicy(db.acme))).toMatch(/connected_app_policies_agency_key/);
  expect(await postgresError(addPolicy(db.beta, db.acme))).toMatch(/row-level security/);
  expect(await withTenant(db.app.db, db.beta, (tx) => tx.select().from(policies))).toEqual([]);
  expect(await db.app.db.select().from(policies)).toEqual([]);
  const remove = withTenant(db.app.db, db.acme, (tx) => tx.delete(policies));
  expect(await postgresError(remove)).toMatch(/permission denied/);
});

it("closes every connection when an agency is suspended, and keeps them closed", async () => {
  const session = await sessionIn(db, db.beta);
  const [grant] = await insertGrant(db, db.beta, session, "c".repeat(64));
  await addPolicy(db.beta);
  const status = (value: "active" | "suspended") =>
    db.owner.db.update(agencies).set({ status: value }).where(eq(agencies.id, db.beta));

  await status("suspended");
  await status("active");

  const [policy] = await withTenant(db.app.db, db.beta, (tx) => tx.select().from(policies));
  expect(policy).toMatchObject({ staffEnabled: false, revision: 2 });
  const [after] = await withTenant(db.app.db, db.beta, (tx) =>
    tx.select().from(oauthGrants).where(eq(oauthGrants.id, grant!.id)),
  );
  expect(after!.revokedAt).not.toBeNull();
});
