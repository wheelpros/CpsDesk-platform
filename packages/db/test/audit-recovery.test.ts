import { expect, it } from "vitest";
import { recordAudit } from "../src/audit-log";
import { createDb, type Db, withTenant } from "../src/client";
import { auditEvents } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const fixture = seededDatabase();
const actor = { userId: null, via: "system" as const, ipAddress: null, requestId: null };

function append(db: Db, agency: string, action: string) {
  return withTenant(db, agency, (tx) => recordAudit(tx, agency, actor, { action }));
}

// Read through the application role without a WHERE clause to exercise restored RLS.
function history(db: Db, agency: string) {
  return withTenant(db, agency, (tx) => tx.select().from(auditEvents).orderBy(auditEvents.id));
}

it("restores both agencies' complete audit histories and retains append-only access", async () => {
  const { acme, beta, app, database } = fixture;
  const { container } = database;
  const admin = container.getUsername();
  const archive = "/tmp/recovery.dump";
  const target = "restored";
  const run = async (...command: string[]) => {
    const result = await container.exec(command);
    expect(result.exitCode, result.output).toBe(0);
  };

  await append(app.db, acme, "test.before");
  await append(app.db, beta, "test.other");
  const aborted = new Error("abort synthetic change");
  await expect(
    withTenant(app.db, acme, async (tx) => {
      await recordAudit(tx, acme, actor, { action: "test.aborted" });
      throw aborted;
    }),
  ).rejects.toBe(aborted);
  await append(app.db, acme, "test.after");
  const first = await history(app.db, acme);
  const second = await history(app.db, beta);
  expect(first.map((row) => row.action)).toEqual(
    expect.arrayContaining(["test.before", "test.after"]),
  );
  expect(first.map((row) => row.action)).not.toContain("test.aborted");
  expect(second.map((row) => row.action)).toContain("test.other");

  // Only the throwaway cluster's local socket can be used for backup and restore.
  await run("pg_dump", "-U", admin, "-Fc", "-f", archive, container.getDatabase());
  await run("createdb", "-U", admin, "-O", "cps_owner", target);
  await run("pg_restore", "-U", admin, "--exit-on-error", "-d", target, archive);

  const url = new URL(database.appUrl);
  url.pathname = "/" + target;
  const restored = createDb(url.toString(), 1);
  try {
    for (const [agency, expected] of [
      [acme, first],
      [beta, second],
    ] as const) {
      const rows = await history(restored.db, agency);
      expect(rows).toEqual(expected);
      expect(rows.every((row) => row.agencyId === agency)).toBe(true);
    }
    const remove = withTenant(restored.db, acme, (tx) => tx.delete(auditEvents));
    expect(await postgresError(remove)).toMatch(/permission denied/);
    await append(restored.db, acme, "test.recovered");
    const resumed = await history(restored.db, acme);
    expect(resumed).toHaveLength(first.length + 1);
    expect(resumed).toEqual(
      expect.arrayContaining([...first, expect.objectContaining({ action: "test.recovered" })]),
    );
    expect(await history(restored.db, beta)).toEqual(second);
    expect(await history(app.db, acme)).toEqual(first);
  } finally {
    await restored.pool.end();
  }
});
