import { createDb, sql, withTenant } from "@cpsdesk/db";
import type { TestApp } from "../test-app";
import { agencyIdOf } from "../people";

// The test owns this disposable database. Restore privileges even when the request fails.
export function withoutAuditInsert<T>(portal: TestApp, run: () => Promise<T>) {
  return denyInsert(portal, "mcp_tool_calls", run);
}

export function withoutApprovalAudit<T>(portal: TestApp, run: () => Promise<T>) {
  return denyInsert(portal, "audit_events", run);
}

async function denyInsert<T>(
  portal: TestApp,
  table: "mcp_tool_calls" | "audit_events",
  run: () => Promise<T>,
) {
  const id = await agencyIdOf(portal.app, "demo");
  const { db, pool } = createDb(portal.database.ownerUrl, 1);
  try {
    await withTenant(db, id, (tx) =>
      tx.execute(sql`revoke insert on ${sql.identifier(table)} from cps_app`),
    );
    try {
      return await run();
    } finally {
      await withTenant(db, id, (tx) =>
        tx.execute(sql`grant insert on ${sql.identifier(table)} to cps_app`),
      );
    }
  } finally {
    await pool.end();
  }
}

export async function withActivityLock<T>(portal: TestApp, run: () => Promise<T>) {
  const id = await agencyIdOf(portal.app, "demo");
  const { db, pool } = createDb(portal.database.ownerUrl, 1);
  try {
    return await withTenant(db, id, async (tx) => {
      await tx.execute(sql`lock table mcp_tool_calls in access exclusive mode`);
      return run();
    });
  } finally {
    await pool.end();
  }
}
