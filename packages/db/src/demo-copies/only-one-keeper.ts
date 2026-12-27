import { sql } from "drizzle-orm";
import type { Db } from "../client";

/**
 * Runs the work unless another keeper is at it, as happens for a moment while
 * a new version replaces the old. The lock belongs to a transaction, so it
 * goes when the process does. The work itself needs a second connection.
 */
export async function onlyOneKeeper(db: Db, work: () => Promise<void>): Promise<void> {
  await db.transaction(async (tx) => {
    const lock = await tx.execute<{ taken: boolean }>(
      sql`select pg_try_advisory_xact_lock(hashtext('demo_keeper')) as taken`,
    );
    if (lock.rows[0]?.taken) await work();
  });
}
