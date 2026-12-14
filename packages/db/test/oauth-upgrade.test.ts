import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { afterAll, expect, it } from "vitest";
import { runMigrations, withTenant } from "../src/client";
import { oauthGrants } from "../src/schema";
import { migrationsFolder } from "../src/testing";
import { sessionIn } from "./support/oauth-grants";
import { seededDatabase } from "./support/seeded-database";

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
const db = seededDatabase(folder);

it("upgrades live and revoked Phase 1 grants in place and tolerates migration retry", async () => {
  const session = await sessionIn(db, db.acme);
  const legacyInsert = (hash: string) =>
    withTenant(db.app.db, db.acme, (tx) =>
      tx.execute(sql`
    insert into oauth_grants (agency_id, session_id, provider_hash, application_id, consent, expires_at)
    values (${db.acme}, ${session}, ${hash}, 'cpsdesk-claude',
      '{"version":1,"approved":{"whoami":[]}}', now() + interval '1 day')`),
    );
  await legacyInsert("a".repeat(64));
  await withTenant(db.app.db, db.acme, (tx) =>
    tx.execute(sql`update oauth_grants set revoked_at = now()`),
  );
  await legacyInsert("b".repeat(64));
  const before = await withTenant(db.app.db, db.acme, (tx) =>
    tx.execute(sql`select to_jsonb(g) as grant from oauth_grants g order by provider_hash`),
  );
  await runMigrations(db.database.ownerUrl, migrationsFolder);
  await runMigrations(db.database.ownerUrl, migrationsFolder);
  const after = await withTenant(db.app.db, db.acme, (tx) =>
    tx.execute(
      sql`select to_jsonb(g) - 'registration_id' as grant from oauth_grants g order by provider_hash`,
    ),
  );
  expect(after.rows).toEqual(before.rows);
  await legacyInsert("c".repeat(64));
  const grants = await withTenant(db.app.db, db.acme, (tx) => tx.select().from(oauthGrants));
  expect(grants.map((g) => g.registrationId)).toEqual([null, null, null]);
});
