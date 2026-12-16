import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createDb, runMigrations, withTenant } from "../src/client";
import { oauthGrants } from "../src/schema";
import { migrationsFolder, startTestDatabase, type TestDatabase } from "../src/testing";

const folder = mkdtempSync(join(tmpdir(), "cpsdesk-phase1-"));
const journal = "meta/_journal.json";
const history = JSON.parse(readFileSync(join(migrationsFolder, journal), "utf8"));
const entries = history.entries.filter((entry: { idx: number }) => entry.idx <= 57);
mkdirSync(join(folder, "meta"));
writeFileSync(join(folder, journal), JSON.stringify({ ...history, entries }));
for (const { tag } of entries) {
  const file = tag + ".sql";
  copyFileSync(join(migrationsFolder, file), join(folder, file));
}
afterAll(() => rmSync(folder, { recursive: true, force: true }));

let database: TestDatabase;
let app: ReturnType<typeof createDb>;
const agencyId = crypto.randomUUID();
const sessionId = crypto.randomUUID();

beforeAll(async () => {
  database = await startTestDatabase(folder);
  const owner = createDb(database.ownerUrl, 1);
  try {
    await owner.db.execute(sql`
      insert into agencies (id, subdomain, name) values (${agencyId}, 'acme', 'Acme')`);
  } finally {
    await owner.pool.end();
  }

  // The current demo seed and ORM models include columns that didn't exist at migration 0057.
  app = createDb(database.appUrl, 1);
  const staffId = crypto.randomUUID();
  await withTenant(app.db, agencyId, async (tx) => {
    await tx.execute(sql`
      insert into users (id, agency_id, kind, role, email, name)
      values (${staffId}, ${agencyId}, 'staff', 'director', 'director@acme.test', 'Acme Director')`);
    await tx.execute(sql`
      insert into sessions (id, agency_id, user_id, token_hash, expires_at)
      values (${sessionId}, ${agencyId}, ${staffId}, ${crypto.randomUUID()}, now() + interval '1 day')`);
  });
});

afterAll(async () => {
  await app?.pool.end();
  await database?.stop();
});

it("upgrades live and revoked Phase 1 grants in place and tolerates migration retry", async () => {
  const legacyInsert = (hash: string) =>
    withTenant(app.db, agencyId, (tx) =>
      tx.execute(sql`
    insert into oauth_grants (agency_id, session_id, provider_hash, application_id, consent, expires_at)
    values (${agencyId}, ${sessionId}, ${hash}, 'cpsdesk-claude',
      '{"version":1,"approved":{"whoami":[]}}', now() + interval '1 day')`),
    );
  await legacyInsert("a".repeat(64));
  await withTenant(app.db, agencyId, (tx) =>
    tx.execute(sql`update oauth_grants set revoked_at = now()`),
  );
  await legacyInsert("b".repeat(64));
  const before = await withTenant(app.db, agencyId, (tx) =>
    tx.execute(sql`select to_jsonb(g) as grant from oauth_grants g order by provider_hash`),
  );
  await runMigrations(database.ownerUrl, migrationsFolder);
  await runMigrations(database.ownerUrl, migrationsFolder);
  const after = await withTenant(app.db, agencyId, (tx) =>
    tx.execute(
      sql`select to_jsonb(g) - 'registration_id' as grant from oauth_grants g order by provider_hash`,
    ),
  );
  expect(after.rows).toEqual(before.rows);
  await legacyInsert("c".repeat(64));
  const grants = await withTenant(app.db, agencyId, (tx) => tx.select().from(oauthGrants));
  expect(grants.map((g) => g.registrationId)).toEqual([null, null, null]);
});
