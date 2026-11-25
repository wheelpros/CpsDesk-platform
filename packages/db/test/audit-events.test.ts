import { describe, expect, it } from "vitest";
import { recordAudit, withTenant } from "../src/client";
import { auditEvents } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

describe("audit events", () => {
  const actor = { userId: null, via: "system" as const, ipAddress: null, requestId: null };

  it("can be added and read by the API's role", async () => {
    await withTenant(db.app.db, db.acme, (tx) =>
      recordAudit(tx, db.acme, actor, { action: "test.recorded" }),
    );
    const rows = await withTenant(db.app.db, db.acme, (tx) => tx.select().from(auditEvents));
    expect(rows.map((r) => r.action)).toContain("test.recorded");
  });

  it("can't be changed or removed by the API's role", async () => {
    const update = withTenant(db.app.db, db.acme, (tx) =>
      tx.update(auditEvents).set({ action: "rewritten" }),
    );
    expect(await postgresError(update)).toMatch(/permission denied/);
    const remove = withTenant(db.app.db, db.acme, (tx) => tx.delete(auditEvents));
    expect(await postgresError(remove)).toMatch(/permission denied/);
  });
});
