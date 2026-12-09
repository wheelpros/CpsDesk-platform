import { sql } from "drizzle-orm";
import type { TenantTx } from "../client";

/**
 * Removes up to 5,000 audit rows older than the 12 months Tracking keeps, for
 * the agency on the transaction, and answers how many went. The API's role
 * can't delete audit rows itself; prune_audit_events() does only this.
 */
export async function pruneAuditEvents(tx: TenantTx): Promise<number> {
  const result = await tx.execute<{ removed: number }>(sql`select prune_audit_events() as removed`);
  return result.rows[0]?.removed ?? 0;
}
