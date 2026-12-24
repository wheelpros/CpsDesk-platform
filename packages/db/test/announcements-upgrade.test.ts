import { rmSync } from "node:fs";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, runMigrations, withTenant } from "../src/client";
import { migrationsFolder, startTestDatabase, type TestDatabase } from "../src/testing";
import { migrationsBefore } from "./support/migrations-before";

const ANNOUNCEMENT_EDITS = 90;
const folder = migrationsBefore(ANNOUNCEMENT_EDITS);
const agency = crypto.randomUUID();
let database: TestDatabase;
let app: ReturnType<typeof createDb>;

beforeAll(async () => {
  database = await startTestDatabase(folder);
  const owner = createDb(database.ownerUrl, 1);
  try {
    await owner.db.execute(
      sql`insert into agencies (id, subdomain, name) values (${agency}, 'demo', 'Demo')`,
    );
  } finally {
    await owner.pool.end();
  }
  app = createDb(database.appUrl, 1);
});

afterAll(async () => {
  await app?.pool.end();
  await database?.stop();
  rmSync(folder, { recursive: true, force: true });
});

it("counts who an earlier announcement reached from the notices that are left", async () => {
  await withTenant(app.db, agency, async (tx) => {
    const people = [crypto.randomUUID(), crypto.randomUUID()];
    for (const id of people) {
      await tx.execute(sql`insert into users (id, agency_id, kind, role, name, email)
        values (${id}, ${agency}, 'staff', 'admin', 'Reader', ${`${id}@demo.test`})`);
    }
    for (const [title, readers] of [
      ["Read by two", people],
      ["Notices cleared", []],
    ] as const) {
      const id = crypto.randomUUID();
      await tx.execute(sql`insert into announcements (id, agency_id, audience, title, body, sent_by_name)
        values (${id}, ${agency}, 'team', ${title}, 'Text', 'Sender')`);
      for (const reader of readers) {
        await tx.execute(sql`insert into notifications
          (agency_id, user_id, type, category, target_type, target_id, params)
          values (${agency}, ${reader}, 'announcements.sent', 'announcements', 'announcement', ${id}, '{}')`);
      }
    }
  });

  await runMigrations(database.ownerUrl, migrationsFolder);

  const kept = await withTenant(app.db, agency, (tx) =>
    tx.execute(sql`select title, recipient_count, edited_at from announcements order by title`),
  );
  expect(kept.rows).toEqual([
    { title: "Notices cleared", recipient_count: 0, edited_at: null },
    { title: "Read by two", recipient_count: 2, edited_at: null },
  ]);
  const forced = await app.db.execute(sql`select relname from pg_class
    where relname in ('announcements', 'notifications') and relforcerowsecurity`);
  expect(forced.rows).toHaveLength(2);
});

describe("who earlier announcements went to", () => {
  const folderBefore = migrationsBefore(92);
  let older: TestDatabase;
  let reader: ReturnType<typeof createDb>;

  beforeAll(async () => {
    older = await startTestDatabase(folderBefore);
    const owner = createDb(older.ownerUrl, 1);
    try {
      await owner.db.execute(
        sql`insert into agencies (id, subdomain, name) values (${agency}, 'demo', 'Demo')`,
      );
    } finally {
      await owner.pool.end();
    }
    reader = createDb(older.appUrl, 1);
  });

  afterAll(async () => {
    await reader?.pool.end();
    await older?.stop();
    rmSync(folderBefore, { recursive: true, force: true });
  });

  it("are listed from the notices left, and marked where some may be gone", async () => {
    const person = crypto.randomUUID();
    await withTenant(reader.db, agency, async (tx) => {
      await tx.execute(sql`insert into users (id, agency_id, kind, role, name, email)
        values (${person}, ${agency}, 'staff', 'admin', 'Reader', 'reader@demo.test')`);
      for (const [title, days, everyone] of [
        ["Last week", 7, true],
        ["Last spring", 200, false],
      ] as const) {
        const id = crypto.randomUUID();
        await tx.execute(sql`insert into announcements
          (id, agency_id, audience, title, body, sent_by_name, created_at)
          values (${id}, ${agency}, 'team', ${title}, 'Text', 'Sender',
            now() - make_interval(days => ${days}))`);
        await tx.execute(sql`insert into notifications
          (agency_id, user_id, type, category, target_type, target_id, params)
          values (${agency}, ${person}, 'announcements.sent', 'announcements', 'announcement', ${id}, '{}')`);
        await tx.execute(sql`insert into audit_events
          (agency_id, action, target_type, target_id, after, via)
          values (${agency}, 'announcement.sent', 'announcement', ${id},
            ${JSON.stringify({ everyone })}::jsonb, 'browser')`);
      }
    });

    await runMigrations(older.ownerUrl, migrationsFolder);

    const kept = await withTenant(reader.db, agency, (tx) =>
      tx.execute(sql`select a.title, a.everyone, a.recipients_complete, a.version, r.user_id
        from announcements a join announcement_recipients r on r.announcement_id = a.id
        order by a.title`),
    );
    expect(kept.rows).toEqual([
      {
        title: "Last spring",
        everyone: false,
        recipients_complete: false,
        version: 1,
        user_id: person,
      },
      {
        title: "Last week",
        everyone: true,
        recipients_complete: true,
        version: 1,
        user_id: person,
      },
    ]);
    const forced = await reader.db.execute(sql`select relname from pg_class
      where relname in ('announcements', 'notifications', 'audit_events', 'announcement_recipients')
        and relforcerowsecurity`);
    expect(forced.rows).toHaveLength(4);
  });
});
