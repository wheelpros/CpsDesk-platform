import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { createDb, runMigrations, withTenant } from "../src/client";
import { chats } from "../src/schema";
import { migrationsFolder, startTestDatabase } from "../src/testing";

it("attaches old chats to each company's owner, or to nobody without one, under forced RLS, including suspended agencies", async () => {
  const folder = mkdtempSync(join(tmpdir(), "messages-upgrade-"));
  const journal = "meta/_journal.json";
  const history = JSON.parse(readFileSync(join(migrationsFolder, journal), "utf8"));
  const entries = history.entries.filter((e: { idx: number }) => e.idx <= 72);
  mkdirSync(join(folder, "meta"));
  writeFileSync(join(folder, journal), JSON.stringify({ ...history, entries }));
  for (const { tag } of entries)
    copyFileSync(join(migrationsFolder, tag + ".sql"), join(folder, tag + ".sql"));
  const database = await startTestDatabase(folder);
  const owner = createDb(database.ownerUrl, 1);
  try {
    const ids = new Map<string, string>();
    for (const status of ["active", "suspended"]) {
      const agency = crypto.randomUUID(),
        member = crypto.randomUUID(),
        company = crypto.randomUUID(),
        ownerless = crypto.randomUUID(),
        director = crypto.randomUUID();
      ids.set(agency, member);
      await owner.db.execute(
        sql`insert into agencies(id,subdomain,name,status) values(${agency},${status},'Test',${status})`,
      );
      await withTenant(owner.db, agency, async (tx) => {
        await tx.execute(
          sql`insert into client_accounts(id,agency_id,name) values (${company},${agency},'Test')`,
        );
        await tx.execute(sql`insert into users(id,agency_id,kind,role,email,name,client_account_id) values
      (${director},${agency},'staff','director','staff@example.test','Staff',null),
      (${member},${agency},'client',null,'owner@example.test','Owner',${company})`);
        await tx.execute(sql`update client_accounts set owner_user_id=${member}`);
        await tx.execute(sql`insert into chats(agency_id,kind,staff_user_id,client_account_id,last_seq,b_read_seq)
      values (${agency},'client',${director},${company},3,2)`);
        await tx.execute(
          sql`insert into client_accounts(id,agency_id,name) values (${ownerless},${agency},'Ownerless')`,
        );
        await tx.execute(sql`insert into chats(agency_id,kind,staff_user_id,client_account_id,last_seq,b_read_seq)
      values (${agency},'client',${director},${ownerless},5,4)`);
      });
    }
    await runMigrations(database.ownerUrl, migrationsFolder);
    await runMigrations(database.ownerUrl, migrationsFolder);
    for (const [agency, member] of ids) {
      const rows = await withTenant(owner.db, agency, (tx) =>
        tx.select().from(chats).orderBy(chats.lastSeq),
      );
      expect(rows).toMatchObject([
        { clientUserId: member, lastSeq: 3, bReadSeq: 2 },
        { clientUserId: null, lastSeq: 5, bReadSeq: 4 },
      ]);
    }
  } finally {
    await owner.pool.end();
    await database.stop();
    rmSync(folder, { recursive: true, force: true });
  }
}, 120_000);
