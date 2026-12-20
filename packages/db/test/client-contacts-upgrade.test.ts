import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createDb, runMigrations, withTenant } from "../src/client";
import { migrationsFolder, startTestDatabase, type TestDatabase } from "../src/testing";

const folder = mkdtempSync(join(tmpdir(), "cpsdesk-client-contacts-"));
let database: TestDatabase;
let app: ReturnType<typeof createDb>;
const demo = crypto.randomUUID();
const other = crypto.randomUUID();

beforeAll(async () => {
  const journal = "meta/_journal.json";
  const history = JSON.parse(readFileSync(join(migrationsFolder, journal), "utf8"));
  const entries = history.entries.filter((entry: { idx: number }) => entry.idx <= 72);
  mkdirSync(join(folder, "meta"));
  writeFileSync(join(folder, journal), JSON.stringify({ ...history, entries }));
  for (const { tag } of entries) {
    const file = tag + ".sql";
    copyFileSync(join(migrationsFolder, file), join(folder, file));
  }
  database = await startTestDatabase(folder);
  const owner = createDb(database.ownerUrl, 1);
  try {
    await owner.db.execute(sql`insert into agencies (id, subdomain, name)
      values (${demo}, 'demo', 'Demo'), (${other}, 'other', 'Other')`);
  } finally {
    await owner.pool.end();
  }
  app = createDb(database.appUrl, 1);
  // Same address and number at two agencies. Only one is a demo fixture.
  for (const agency of [demo, other]) {
    await withTenant(app.db, agency, async (tx) => {
      const company = crypto.randomUUID();
      const person = crypto.randomUUID();
      await tx.execute(sql`insert into client_accounts (id, agency_id, name)
        values (${company}, ${agency}, 'Nile Fashion House')`);
      await tx.execute(sql`insert into users (id, agency_id, client_account_id, kind, name, email, whatsapp)
        values (${person}, ${agency}, ${company}, 'client', 'Owner', 'nile@demo.test', '+966 55 515 3304')`);
      await tx.execute(
        sql`update client_accounts set owner_user_id = ${person} where id = ${company}`,
      );
    });
  }
});

afterAll(async () => {
  await app?.pool.end();
  await database?.stop();
  rmSync(folder, { recursive: true, force: true });
});

it("rolls back on non-demo numbers, then transfers only the original demo contact on retry", async () => {
  const migrate = () => runMigrations(database.ownerUrl, migrationsFolder);
  await expect(migrate()).rejects.toMatchObject({
    cause: expect.objectContaining({
      message: expect.stringContaining("Personal contacts require review"),
    }),
  });
  for (const agency of [demo, other]) {
    const people = await withTenant(app.db, agency, (tx) =>
      tx.execute(sql`select whatsapp from users`),
    );
    expect(people.rows).toEqual([{ whatsapp: "+966 55 515 3304" }]);
  }
  await withTenant(app.db, other, (tx) => tx.execute(sql`update users set whatsapp = null`));
  await migrate();
  await migrate();
  for (const agency of [demo, other]) {
    const company = await withTenant(app.db, agency, (tx) =>
      tx.execute(sql`select phone, whatsapp from client_accounts`),
    );
    expect(company.rows).toEqual([
      { phone: null, whatsapp: agency === demo ? "+966 55 515 3304" : null },
    ]);
  }
  const columns = await app.db.execute(sql`select column_name from information_schema.columns
    where table_schema = 'public' and table_name = 'users' and column_name in ('phone', 'whatsapp')`);
  expect(columns.rows).toEqual([]);
});
