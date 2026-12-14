import { createDb, sql, withTenant } from "@cpsdesk/db";
import type { TestApp } from "../test-app";
import { agencyIdOf } from "../people";

// The test owns this disposable database. Restore privileges even when the request fails.
export async function withoutAuditInsert<T>(portal: TestApp, run: () => Promise<T>) {
  const id = await agencyIdOf(portal.app, "demo");
  const { db, pool } = createDb(portal.database.ownerUrl, 1);
  try {
    await withTenant(db, id, (tx) => tx.execute(sql`revoke insert on mcp_tool_calls from cps_app`));
    try {
      return await run();
    } finally {
      await withTenant(db, id, (tx) => tx.execute(sql`grant insert on mcp_tool_calls to cps_app`));
    }
  } finally {
    await pool.end();
  }
}
