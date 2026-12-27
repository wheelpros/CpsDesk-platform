import { eq, sql } from "drizzle-orm";
import { withTenant, type Db, type TenantTx } from "../client";
import { agencies, agencyNames, demoCopies } from "../schema";
import { deleteOrder } from "./delete-order";

export class NotADemoCopyError extends Error {
  constructor(agencyId: string) {
    super(`Agency ${agencyId} isn't a visitor's demo copy, so it can't be removed.`);
  }
}

/** Throws unless the agency is a visitor's copy. Nothing about a copy is deleted before this has passed. */
export async function assertDemoCopy(db: Db, agencyId: string): Promise<void> {
  await withTenant(db, agencyId, (tx) => assertCopyIn(tx, agencyId));
}

/**
 * Deletes a visitor's copy with every row it has, in one transaction. Run as
 * cps_owner, after its files. Any agency without a demo_copies row is refused,
 * the main demo and real portals included.
 */
export async function removeDemoCopy(db: Db, agencyId: string): Promise<void> {
  await withTenant(db, agencyId, async (tx) => {
    await assertCopyIn(tx, agencyId);
    for (const table of await deleteOrder(tx))
      await tx.execute(sql`delete from ${sql.identifier(table)} where agency_id = ${agencyId}`);
    await tx.delete(agencyNames).where(eq(agencyNames.agencyId, agencyId));
    await tx.delete(agencies).where(eq(agencies.id, agencyId));
  });
}

async function assertCopyIn(tx: TenantTx, agencyId: string) {
  const [copy] = await tx
    .select({ id: demoCopies.id })
    .from(demoCopies)
    .where(eq(demoCopies.agencyId, agencyId))
    .for("update");
  if (!copy) throw new NotADemoCopyError(agencyId);
}
