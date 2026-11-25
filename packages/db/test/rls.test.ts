import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { startTestDatabase, type TestDatabase } from "../src/testing";
import { agencyBySubdomain, createDb, recordAudit, withTenant, type Db } from "../src/client";
import { seedDemo } from "../src/seed";
import {
  agencies,
  auditEvents,
  clientAccounts,
  clientNotes,
  clientStaff,
  phaseAssignments,
  phaseTeammates,
  projectPhases,
  projects,
  storedFiles,
  users,
} from "../src/schema";

/** Drizzle wraps driver errors; the Postgres message is on cause. */
async function postgresError(work: Promise<unknown>): Promise<string> {
  const error = await work.then(
    () => null,
    (e: Error) => e,
  );
  if (!error) throw new Error("expected the query to fail");
  return String((error.cause as Error | undefined)?.message ?? error.message);
}

let database: TestDatabase;
let app: { db: Db; pool: { end: () => Promise<void> } };
let owner: typeof app;
let acme: string;
let beta: string;

beforeAll(async () => {
  database = await startTestDatabase();
  owner = createDb(database.ownerUrl, 2);
  app = createDb(database.appUrl, 4);
  const ids = await seedDemo(owner.db);
  acme = ids.acme!;
  beta = ids.beta!;
}, 120_000);

afterAll(async () => {
  await app?.pool.end();
  await owner?.pool.end();
  await database?.stop();
});

describe("every agency-owned table", () => {
  it("has agency_id with a foreign key, an index, forced RLS and a policy", async () => {
    const { rows } = await owner.db.execute<{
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
    const { rows } = await owner.db.execute<{ table: string }>(sql`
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
    const rows = await app.db.select().from(clientAccounts);
    expect(rows).toEqual([]);
  });

  it("shows only the current agency's rows", async () => {
    const rows = await withTenant(app.db, acme, (tx) => tx.select().from(clientAccounts));
    expect(rows.length).toBe(2);
    expect(rows.every((r) => r.agencyId === acme)).toBe(true);
  });

  it("refuses to write a row into another agency", async () => {
    const write = withTenant(app.db, acme, (tx) =>
      tx.insert(clientAccounts).values({ agencyId: beta, name: "Smuggled" }),
    );
    expect(await postgresError(write)).toMatch(/row-level security/);
  });

  it("refuses to move a row to another agency", async () => {
    const move = withTenant(app.db, acme, (tx) =>
      tx.update(clientAccounts).set({ agencyId: beta }).where(eq(clientAccounts.agencyId, acme)),
    );
    expect(await postgresError(move)).toMatch(/row-level security/);
  });

  it("can't change another agency's rows even by id", async () => {
    const [betaRow] = await withTenant(app.db, beta, (tx) => tx.select().from(clientAccounts));
    const updated = await withTenant(app.db, acme, (tx) =>
      tx
        .update(clientAccounts)
        .set({ name: "Hijacked" })
        .where(eq(clientAccounts.id, betaRow!.id))
        .returning(),
    );
    expect(updated).toEqual([]);
  });

  it("does not carry the agency over to the next transaction on the same connection", async () => {
    const single = createDb(database.appUrl, 1);
    try {
      await withTenant(single.db, acme, (tx) => tx.select().from(clientAccounts));
      const after = await single.db.select().from(clientAccounts);
      expect(after).toEqual([]);
    } finally {
      await single.pool.end();
    }
  });

  it("sees only its own agency row", async () => {
    const rows = await withTenant(app.db, acme, (tx) => tx.select().from(agencies));
    expect(rows.map((r) => r.id)).toEqual([acme]);
  });

  it("changes its own agency's time zone, and nothing else about any agency", async () => {
    const changed = await withTenant(app.db, acme, (tx) =>
      tx.update(agencies).set({ timeZone: "Africa/Cairo" }).returning({ id: agencies.id }),
    );
    expect(changed.map((row) => row.id)).toEqual([acme]);
    const [other] = await owner.db.select().from(agencies).where(eq(agencies.id, beta));
    expect(other!.timeZone).not.toBe("Africa/Cairo");
    for (const change of [{ name: "Taken" }, { subdomain: "taken" }, { status: "suspended" }]) {
      const attempt = withTenant(app.db, acme, (tx) =>
        tx.update(agencies).set(change as Partial<typeof agencies.$inferInsert>),
      );
      expect(await postgresError(attempt)).toMatch(/permission denied/);
    }
  });

  it("can't create agencies", async () => {
    const create = app.db.insert(agencies).values({ subdomain: "evil", name: "Evil" });
    expect(await postgresError(create)).toMatch(/permission denied/);
  });
});

describe("agencyBySubdomain", () => {
  it("finds an active agency by host label, case-insensitively", async () => {
    const found = await agencyBySubdomain(app.db, "ACME");
    expect(found).toMatchObject({ id: acme, subdomain: "acme", defaultLocale: "en" });
  });

  it("returns null for an unknown or suspended agency", async () => {
    expect(await agencyBySubdomain(app.db, "nobody")).toBeNull();
    await owner.db.update(agencies).set({ status: "suspended" }).where(eq(agencies.id, beta));
    expect(await agencyBySubdomain(app.db, "beta")).toBeNull();
    await owner.db.update(agencies).set({ status: "active" }).where(eq(agencies.id, beta));
  });
});

describe("withTenant", () => {
  it("rejects an agency id that is not a uuid", async () => {
    await expect(withTenant(app.db, "1' or '1'='1", async () => 0)).rejects.toThrow(/invalid/);
  });
});

describe("user roles", () => {
  it("match the permission catalog's roles", async () => {
    const { ROLES } = await import("@cpsdesk/permissions");
    const { USER_ROLES } = await import("../src/schema");
    expect([...USER_ROLES].sort()).toEqual([...ROLES].sort());
  });

  it("allow one Director per agency", async () => {
    const second = withTenant(owner.db, acme, (tx) =>
      tx.insert(users).values({
        agencyId: acme,
        kind: "staff",
        role: "director",
        email: "second@acme.test",
        name: "Second",
      }),
    );
    expect(await postgresError(second)).toMatch(/users_one_director_key/);
  });

  it("keep roles off clients and require one for staff", async () => {
    const [account] = await withTenant(owner.db, acme, (tx) => tx.select().from(clientAccounts));
    const insert = (kind: "staff" | "client", role: "admin" | null) =>
      withTenant(owner.db, acme, (tx) =>
        tx.insert(users).values({
          agencyId: acme,
          kind,
          role,
          clientAccountId: kind === "client" ? account!.id : null,
          email: `${kind}-${role}@x.test`,
          name: "X",
        }),
      );
    expect(await postgresError(insert("client", "admin"))).toMatch(/users_role_check/);
    expect(await postgresError(insert("staff", null))).toMatch(/users_role_check/);
  });
});

describe("client people", () => {
  it("belong to exactly one client account, and staff to none", async () => {
    const [account] = await withTenant(owner.db, acme, (tx) => tx.select().from(clientAccounts));
    const insert = (kind: "staff" | "client", clientAccountId: string | null) =>
      withTenant(owner.db, acme, (tx) =>
        tx.insert(users).values({
          agencyId: acme,
          kind,
          role: kind === "staff" ? "admin" : null,
          clientAccountId,
          email: `${kind}-${clientAccountId ?? "none"}@people.test`,
          name: "X",
        }),
      );
    expect(await postgresError(insert("client", null))).toMatch(/users_client_account_check/);
    expect(await postgresError(insert("staff", account!.id))).toMatch(/users_client_account_check/);
  });

  it("can't join another agency's client account", async () => {
    const [betaAccount] = await withTenant(owner.db, beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    const join = withTenant(owner.db, acme, (tx) =>
      tx.insert(users).values({
        agencyId: acme,
        kind: "client",
        clientAccountId: betaAccount!.id,
        email: "smuggled@people.test",
        name: "X",
      }),
    );
    expect(await postgresError(join)).toMatch(/users_client_account_fk/);
  });

  it("go with their account, along with its staff team and notes", async () => {
    const ids = await withTenant(owner.db, acme, async (tx) => {
      const [account] = await tx
        .insert(clientAccounts)
        .values({ agencyId: acme, name: "Short Lived" })
        .returning();
      const [person] = await tx
        .insert(users)
        .values({
          agencyId: acme,
          kind: "client",
          clientAccountId: account!.id,
          email: "short-lived@people.test",
          name: "Short Lived Owner",
        })
        .returning();
      await tx
        .update(clientAccounts)
        .set({ ownerUserId: person!.id })
        .where(eq(clientAccounts.id, account!.id));
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      await tx
        .insert(clientStaff)
        .values({ agencyId: acme, clientAccountId: account!.id, userId: director!.id });
      await tx.insert(clientNotes).values({
        agencyId: acme,
        clientAccountId: account!.id,
        authorUserId: director!.id,
        body: "Remember me",
      });
      return { account: account!.id, person: person!.id };
    });

    await withTenant(owner.db, acme, (tx) =>
      tx.delete(clientAccounts).where(eq(clientAccounts.id, ids.account)),
    );

    const left = await withTenant(owner.db, acme, async (tx) => ({
      people: await tx.select().from(users).where(eq(users.id, ids.person)),
      team: await tx.select().from(clientStaff).where(eq(clientStaff.clientAccountId, ids.account)),
      notes: await tx
        .select()
        .from(clientNotes)
        .where(eq(clientNotes.clientAccountId, ids.account)),
    }));
    expect(left).toEqual({ people: [], team: [], notes: [] });
  });

  it("keep notes to 5,000 characters", async () => {
    const write = withTenant(owner.db, acme, async (tx) => {
      const [account] = await tx.select().from(clientAccounts);
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      await tx.insert(clientNotes).values({
        agencyId: acme,
        clientAccountId: account!.id,
        authorUserId: director!.id,
        body: "x".repeat(5001),
      });
    });
    expect(await postgresError(write)).toMatch(/client_notes_body_length/);
  });

  it("lose their manager link, not their row, when the manager goes", async () => {
    const ids = await withTenant(owner.db, acme, async (tx) => {
      const [manager] = await tx
        .insert(users)
        .values({
          agencyId: acme,
          kind: "staff",
          role: "super_admin",
          email: "m@people.test",
          name: "M",
        })
        .returning();
      const [report] = await tx
        .insert(users)
        .values({
          agencyId: acme,
          kind: "staff",
          role: "admin",
          email: "r@people.test",
          name: "R",
          reportsTo: manager!.id,
        })
        .returning();
      return { manager: manager!.id, report: report!.id };
    });
    await withTenant(owner.db, acme, (tx) => tx.delete(users).where(eq(users.id, ids.manager)));
    const [report] = await withTenant(owner.db, acme, (tx) =>
      tx.select().from(users).where(eq(users.id, ids.report)),
    );
    expect(report).toMatchObject({ agencyId: acme, reportsTo: null });
  });
});

describe("audit events", () => {
  const actor = { userId: null, via: "system" as const, ipAddress: null, requestId: null };

  it("can be added and read by the API's role", async () => {
    await withTenant(app.db, acme, (tx) =>
      recordAudit(tx, acme, actor, { action: "test.recorded" }),
    );
    const rows = await withTenant(app.db, acme, (tx) => tx.select().from(auditEvents));
    expect(rows.map((r) => r.action)).toContain("test.recorded");
  });

  it("can't be changed or removed by the API's role", async () => {
    const update = withTenant(app.db, acme, (tx) =>
      tx.update(auditEvents).set({ action: "rewritten" }),
    );
    expect(await postgresError(update)).toMatch(/permission denied/);
    const remove = withTenant(app.db, acme, (tx) => tx.delete(auditEvents));
    expect(await postgresError(remove)).toMatch(/permission denied/);
  });
});

describe("projects", () => {
  async function project(agencyId: string, values: Partial<typeof projects.$inferInsert> = {}) {
    return withTenant(owner.db, agencyId, async (tx) => {
      const [account] = await tx.select().from(clientAccounts);
      const [row] = await tx
        .insert(projects)
        .values({
          agencyId,
          clientAccountId: account!.id,
          title: "Launch",
          startDate: "2026-01-01",
          endDate: "2026-02-01",
          ...values,
        })
        .returning();
      return row!;
    });
  }

  const file = (
    projectId: string,
    phaseId: string | null,
    purpose: "phase_team" | "phase_gallery",
  ) => ({
    agencyId: acme,
    projectId,
    phaseId,
    purpose,
    name: "brief.pdf",
    contentType: "application/pdf",
    sizeBytes: 10,
    sha256: "0".repeat(64),
    storageKey: `agencies/${acme}/test/${crypto.randomUUID()}`,
  });

  it("end on or after they start", async () => {
    expect(await postgresError(project(acme, { endDate: "2025-12-31" }))).toMatch(
      /projects_dates_check/,
    );
  });

  it("can't belong to another agency's client", async () => {
    const [betaAccount] = await withTenant(owner.db, beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    expect(await postgresError(project(acme, { clientAccountId: betaAccount!.id }))).toMatch(
      /projects_client_fk/,
    );
  });

  it("keep phase links to web addresses", async () => {
    const { id } = await project(acme);
    const write = withTenant(owner.db, acme, (tx) =>
      tx
        .insert(projectPhases)
        .values({ agencyId: acme, projectId: id, title: "X", link: "javascript:alert(1)" }),
    );
    expect(await postgresError(write)).toMatch(/project_phases_link_check/);
  });

  it("take their phases, team, assignments and file rows with them", async () => {
    const { id } = await project(acme);
    const phaseId = await withTenant(owner.db, acme, async (tx) => {
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      const [phase] = await tx
        .insert(projectPhases)
        .values({ agencyId: acme, projectId: id, title: "Design" })
        .returning();
      await tx
        .insert(phaseTeammates)
        .values({ agencyId: acme, phaseId: phase!.id, userId: director!.id });
      await tx
        .insert(phaseAssignments)
        .values({ agencyId: acme, phaseId: phase!.id, userId: director!.id });
      await tx.insert(storedFiles).values(file(id, phase!.id, "phase_team"));
      return phase!.id;
    });
    await withTenant(owner.db, acme, (tx) => tx.delete(projects).where(eq(projects.id, id)));
    const left = await withTenant(owner.db, acme, async (tx) => ({
      phases: await tx.select().from(projectPhases).where(eq(projectPhases.id, phaseId)),
      teammates: await tx.select().from(phaseTeammates).where(eq(phaseTeammates.phaseId, phaseId)),
      assignments: await tx
        .select()
        .from(phaseAssignments)
        .where(eq(phaseAssignments.phaseId, phaseId)),
      files: await tx.select().from(storedFiles).where(eq(storedFiles.projectId, id)),
    }));
    expect(left).toEqual({ phases: [], teammates: [], assignments: [], files: [] });
  });

  it("only give an assignment to a teammate of the phase", async () => {
    const { id } = await project(acme);
    const write = withTenant(owner.db, acme, async (tx) => {
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      const [phase] = await tx
        .insert(projectPhases)
        .values({ agencyId: acme, projectId: id, title: "Build" })
        .returning();
      await tx
        .insert(phaseAssignments)
        .values({ agencyId: acme, phaseId: phase!.id, userId: director!.id });
    });
    expect(await postgresError(write)).toMatch(/phase_assignments_teammate_fk/);
  });

  it("keep phase files on a phase", async () => {
    const { id } = await project(acme);
    const write = withTenant(owner.db, acme, (tx) =>
      tx.insert(storedFiles).values(file(id, null, "phase_gallery")),
    );
    expect(await postgresError(write)).toMatch(/stored_files_purpose_check/);
  });
});
