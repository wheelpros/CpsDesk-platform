import { describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { agencyBySubdomain, createDb, withTenant } from "../src/client";
import { agencies, clientAccounts } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

describe("every agency-owned table", () => {
  it("has agency_id with a foreign key, an index, forced RLS and a policy", async () => {
    const { rows } = await db.owner.db.execute<{
      table: string;
      rls: boolean;
      forced: boolean;
      policies: number;
      has_fk: boolean;
      has_index: boolean;
    }>(sql`
      select c.relname as table,
             c.relrowsecurity as rls,
             c.relforcerowsecurity as forced,
             (select count(*)::int from pg_policy p where p.polrelid = c.oid) as policies,
             exists (select 1 from pg_constraint k
                     where k.conrelid = c.oid and k.contype = 'f'
                       and k.confrelid = 'agencies'::regclass) as has_fk,
             exists (select 1 from pg_index i
                     where i.indrelid = c.oid and i.indkey[0] = a.attnum) as has_index
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
      join pg_attribute a on a.attrelid = c.oid and a.attname = 'agency_id' and not a.attisdropped
      where c.relkind = 'r'`);

    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row, row.table).toMatchObject({
        rls: true,
        forced: true,
        has_fk: true,
        has_index: true,
      });
      expect(row.policies, row.table).toBeGreaterThan(0);
    }
  });

  it("is the only kind of table besides agencies itself", async () => {
    const { rows } = await db.owner.db.execute<{ table: string }>(sql`
      select c.relname as table from pg_class c
      join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
      where c.relkind = 'r'
        and c.relname <> 'agencies'
        and not exists (select 1 from pg_attribute a
                        where a.attrelid = c.oid and a.attname = 'agency_id')`);
    expect(rows.map((r) => r.table)).toEqual([]);
  });
});

describe("row-level security as the API's role", () => {
  it("shows nothing when no agency is set", async () => {
    const rows = await db.app.db.select().from(clientAccounts);
    expect(rows).toEqual([]);
  });

  it("shows only the current agency's rows", async () => {
    const rows = await withTenant(db.app.db, db.acme, (tx) => tx.select().from(clientAccounts));
    expect(rows.length).toBe(2);
    expect(rows.every((r) => r.agencyId === db.acme)).toBe(true);
  });

  it("refuses to write a row into another agency", async () => {
    const write = withTenant(db.app.db, db.acme, (tx) =>
      tx.insert(clientAccounts).values({ agencyId: db.beta, name: "Smuggled" }),
    );
    expect(await postgresError(write)).toMatch(/row-level security/);
  });

  it("refuses to move a row to another agency", async () => {
    const move = withTenant(db.app.db, db.acme, (tx) =>
      tx
        .update(clientAccounts)
        .set({ agencyId: db.beta })
        .where(eq(clientAccounts.agencyId, db.acme)),
    );
    expect(await postgresError(move)).toMatch(/row-level security/);
  });

  it("can't change another agency's rows even by id", async () => {
    const [betaRow] = await withTenant(db.app.db, db.beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    const updated = await withTenant(db.app.db, db.acme, (tx) =>
      tx
        .update(clientAccounts)
        .set({ name: "Hijacked" })
        .where(eq(clientAccounts.id, betaRow!.id))
        .returning(),
    );
    expect(updated).toEqual([]);
  });

  it("does not carry the agency over to the next transaction on the same connection", async () => {
    const single = createDb(db.database.appUrl, 1);
    try {
      await withTenant(single.db, db.acme, (tx) => tx.select().from(clientAccounts));
      const after = await single.db.select().from(clientAccounts);
      expect(after).toEqual([]);
    } finally {
      await single.pool.end();
    }
  });

  it("sees only its own agency row", async () => {
    const rows = await withTenant(db.app.db, db.acme, (tx) => tx.select().from(agencies));
    expect(rows.map((r) => r.id)).toEqual([db.acme]);
  });

  it("changes its own agency's settings, never its subdomain or status, nor another agency", async () => {
    const changed = await withTenant(db.app.db, db.acme, (tx) =>
      tx.update(agencies).set({ timeZone: "Africa/Cairo" }).returning({ id: agencies.id }),
    );
    expect(changed.map((row) => row.id)).toEqual([db.acme]);
    const [other] = await db.owner.db.select().from(agencies).where(eq(agencies.id, db.beta));
    expect(other!.timeZone).not.toBe("Africa/Cairo");
    for (const change of [{ subdomain: "taken" }, { status: "suspended" }]) {
      const attempt = withTenant(db.app.db, db.acme, (tx) =>
        tx.update(agencies).set(change as Partial<typeof agencies.$inferInsert>),
      );
      expect(await postgresError(attempt)).toMatch(/permission denied/);
    }
  });

  it("can't create agencies", async () => {
    const create = db.app.db.insert(agencies).values({ subdomain: "evil", name: "Evil" });
    expect(await postgresError(create)).toMatch(/permission denied/);
  });
});

describe("agencyBySubdomain", () => {
  it("finds an active agency by host label, case-insensitively", async () => {
    const found = await agencyBySubdomain(db.app.db, "ACME");
    expect(found).toMatchObject({ id: db.acme, subdomain: "acme", defaultLocale: "en" });
  });

  it("returns null for an unknown or suspended agency", async () => {
    expect(await agencyBySubdomain(db.app.db, "nobody")).toBeNull();
    await db.owner.db.update(agencies).set({ status: "suspended" }).where(eq(agencies.id, db.beta));
    expect(await agencyBySubdomain(db.app.db, "beta")).toBeNull();
    await db.owner.db.update(agencies).set({ status: "active" }).where(eq(agencies.id, db.beta));
  });
});

describe("withTenant", () => {
  it("rejects an agency id that is not a uuid", async () => {
    await expect(withTenant(db.app.db, "1' or '1'='1", async () => 0)).rejects.toThrow(/invalid/);
  });
});

it("restores tenant and timeout settings on a reused connection after commit and rollback", async () => {
  const { db: single, pool } = createDb(db.database.appUrl, 1);
  const settings = sql`select nullif(current_setting('app.agency_id',true),'') as agency,
    current_setting('statement_timeout') as statement, current_setting('lock_timeout') as lock`;
  try {
    const original = (await single.execute(settings)).rows;
    for (const rollback of [false, true]) {
      const work = withTenant(
        single,
        db.acme,
        async (tx) => {
          expect((await tx.execute(settings)).rows).toEqual([
            { agency: db.acme, statement: "1500ms", lock: "500ms" },
          ]);
          if (rollback) throw new Error("rollback");
        },
        { statementMs: 1500, lockMs: 500 },
      );
      if (rollback) await expect(work).rejects.toThrow("rollback");
      else await work;
      expect((await single.execute(settings)).rows).toEqual(original);
    }
    await expect(
      withTenant(single, db.acme, async () => undefined, { statementMs: 0, lockMs: 10 }),
    ).rejects.toThrow("timeout");
  } finally {
    await pool.end();
  }
});
