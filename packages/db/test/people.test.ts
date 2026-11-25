import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { withTenant } from "../src/client";
import { clientAccounts, clientNotes, clientStaff, users } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

describe("user roles", () => {
  it("match the permission catalog's roles", async () => {
    const { ROLES } = await import("@cpsdesk/permissions");
    const { USER_ROLES } = await import("../src/schema");
    expect([...USER_ROLES].sort()).toEqual([...ROLES].sort());
  });

  it("allow one Director per agency", async () => {
    const second = withTenant(db.owner.db, db.acme, (tx) =>
      tx.insert(users).values({
        agencyId: db.acme,
        kind: "staff",
        role: "director",
        email: "second@acme.test",
        name: "Second",
      }),
    );
    expect(await postgresError(second)).toMatch(/users_one_director_key/);
  });

  it("keep roles off clients and require one for staff", async () => {
    const [account] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx.select().from(clientAccounts),
    );
    const insert = (kind: "staff" | "client", role: "admin" | null) =>
      withTenant(db.owner.db, db.acme, (tx) =>
        tx.insert(users).values({
          agencyId: db.acme,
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
    const [account] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx.select().from(clientAccounts),
    );
    const insert = (kind: "staff" | "client", clientAccountId: string | null) =>
      withTenant(db.owner.db, db.acme, (tx) =>
        tx.insert(users).values({
          agencyId: db.acme,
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
    const [betaAccount] = await withTenant(db.owner.db, db.beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    const join = withTenant(db.owner.db, db.acme, (tx) =>
      tx.insert(users).values({
        agencyId: db.acme,
        kind: "client",
        clientAccountId: betaAccount!.id,
        email: "smuggled@people.test",
        name: "X",
      }),
    );
    expect(await postgresError(join)).toMatch(/users_client_account_fk/);
  });

  it("go with their account, along with its staff team and notes", async () => {
    const ids = await withTenant(db.owner.db, db.acme, async (tx) => {
      const [account] = await tx
        .insert(clientAccounts)
        .values({ agencyId: db.acme, name: "Short Lived" })
        .returning();
      const [person] = await tx
        .insert(users)
        .values({
          agencyId: db.acme,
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
        .values({ agencyId: db.acme, clientAccountId: account!.id, userId: director!.id });
      await tx.insert(clientNotes).values({
        agencyId: db.acme,
        clientAccountId: account!.id,
        authorUserId: director!.id,
        body: "Remember me",
      });
      return { account: account!.id, person: person!.id };
    });

    await withTenant(db.owner.db, db.acme, (tx) =>
      tx.delete(clientAccounts).where(eq(clientAccounts.id, ids.account)),
    );

    const left = await withTenant(db.owner.db, db.acme, async (tx) => ({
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
    const write = withTenant(db.owner.db, db.acme, async (tx) => {
      const [account] = await tx.select().from(clientAccounts);
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      await tx.insert(clientNotes).values({
        agencyId: db.acme,
        clientAccountId: account!.id,
        authorUserId: director!.id,
        body: "x".repeat(5001),
      });
    });
    expect(await postgresError(write)).toMatch(/client_notes_body_length/);
  });

  it("lose their manager link, not their row, when the manager goes", async () => {
    const ids = await withTenant(db.owner.db, db.acme, async (tx) => {
      const [manager] = await tx
        .insert(users)
        .values({
          agencyId: db.acme,
          kind: "staff",
          role: "super_admin",
          email: "m@people.test",
          name: "M",
        })
        .returning();
      const [report] = await tx
        .insert(users)
        .values({
          agencyId: db.acme,
          kind: "staff",
          role: "admin",
          email: "r@people.test",
          name: "R",
          reportsTo: manager!.id,
        })
        .returning();
      return { manager: manager!.id, report: report!.id };
    });
    await withTenant(db.owner.db, db.acme, (tx) =>
      tx.delete(users).where(eq(users.id, ids.manager)),
    );
    const [report] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx.select().from(users).where(eq(users.id, ids.report)),
    );
    expect(report).toMatchObject({ agencyId: db.acme, reportsTo: null });
  });
});
