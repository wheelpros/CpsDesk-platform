import { describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { pruneAuditEvents, recordAudit } from "../src/audit-log";
import { withTenant } from "../src/client";
import { auditEvents, projects, users } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

const system = { userId: null, via: "system" as const, ipAddress: null, requestId: null };

const firstUser = (agencyId: string, kind: "staff" | "client") =>
  withTenant(db.app.db, agencyId, async (tx) => {
    const [row] = await tx
      .select()
      .from(users)
      .where(and(eq(users.kind, kind), eq(users.agencyId, agencyId)))
      .limit(1);
    return row!;
  });

const rowsOf = (agencyId: string, action: string) =>
  withTenant(db.app.db, agencyId, (tx) =>
    tx.select().from(auditEvents).where(eq(auditEvents.action, action)),
  );

describe("audit events", () => {
  it("can be added and read by the API's role", async () => {
    await withTenant(db.app.db, db.acme, (tx) =>
      recordAudit(tx, db.acme, system, { action: "test.recorded" }),
    );
    expect(await rowsOf(db.acme, "test.recorded")).toHaveLength(1);
  });

  it("can't be changed or removed by the API's role", async () => {
    const update = withTenant(db.app.db, db.acme, (tx) =>
      tx.update(auditEvents).set({ action: "rewritten" }),
    );
    expect(await postgresError(update)).toMatch(/permission denied/);
    const remove = withTenant(db.app.db, db.acme, (tx) => tx.delete(auditEvents));
    expect(await postgresError(remove)).toMatch(/permission denied/);
  });

  it("copies in the staff actor's name and role and the given label", async () => {
    const staff = await firstUser(db.acme, "staff");
    const actor = { ...system, userId: staff.id, via: "browser" as const };
    await withTenant(db.app.db, db.acme, (tx) =>
      recordAudit(tx, db.acme, actor, { action: "test.staff", label: "Website relaunch" }),
    );
    const [row] = await rowsOf(db.acme, "test.staff");
    expect(row).toMatchObject({
      actorName: staff.name,
      actorRole: staff.role,
      actorCompany: null,
      targetLabel: "Website relaunch",
      clientAccountId: null,
    });
  });

  it("marks a client actor and files the change under their own account", async () => {
    const client = await firstUser(db.acme, "client");
    const actor = { ...system, userId: client.id, via: "browser" as const };
    await withTenant(db.app.db, db.acme, (tx) =>
      recordAudit(tx, db.acme, actor, { action: "test.client" }),
    );
    const [row] = await rowsOf(db.acme, "test.client");
    expect(row).toMatchObject({ actorRole: "client", clientAccountId: client.clientAccountId });
    expect(row!.actorCompany).toEqual(expect.any(String));
  });
});

describe("the audited target", () => {
  it("names the target and its client from the record itself", async () => {
    const project = await withTenant(db.app.db, db.acme, async (tx) => {
      const [row] = await tx.select().from(projects).limit(1);
      return row!;
    });
    await withTenant(db.app.db, db.acme, (tx) =>
      recordAudit(tx, db.acme, system, {
        action: "test.project",
        targetType: "project",
        targetId: project.id,
      }),
    );
    const [row] = await rowsOf(db.acme, "test.project");
    expect(row).toMatchObject({
      targetLabel: project.title,
      clientAccountId: project.clientAccountId,
    });
  });

  it("keeps what a delete passes, since the record is already gone", async () => {
    const gone = "00000000-0000-4000-8000-000000000000";
    await withTenant(db.app.db, db.acme, (tx) =>
      recordAudit(tx, db.acme, system, {
        action: "test.deleted",
        targetType: "project",
        targetId: gone,
        label: "Old site",
      }),
    );
    const [row] = await rowsOf(db.acme, "test.deleted");
    expect(row).toMatchObject({ targetLabel: "Old site", clientAccountId: null });
  });
});

describe("pruning audit events", () => {
  const aged = (agencyId: string, action: string, monthsAgo: number) =>
    withTenant(db.owner.db, agencyId, (tx) =>
      tx.insert(auditEvents).values({
        agencyId,
        action,
        via: "system",
        createdAt: new Date(Date.now() - monthsAgo * 31 * 24 * 60 * 60 * 1000),
      }),
    );

  it("removes only rows past 12 months, and only the agency's own", async () => {
    await aged(db.acme, "test.old", 13);
    await aged(db.acme, "test.recent", 11);
    await aged(db.beta, "test.old", 13);

    const removed = await withTenant(db.app.db, db.acme, (tx) => pruneAuditEvents(tx));

    expect(removed).toBeGreaterThanOrEqual(1);
    expect(await rowsOf(db.acme, "test.old")).toHaveLength(0);
    expect(await rowsOf(db.acme, "test.recent")).toHaveLength(1);
    expect(await rowsOf(db.beta, "test.old")).toHaveLength(1);
  });

  it("removes nothing when no agency is set", async () => {
    await aged(db.acme, "test.unscoped", 13);
    const removed = await db.app.db.transaction((tx) => pruneAuditEvents(tx));
    expect(removed).toBe(0);
    expect(await rowsOf(db.acme, "test.unscoped")).toHaveLength(1);
  });
});
