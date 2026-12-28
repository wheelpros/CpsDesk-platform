import { and, eq, isNotNull, ne } from "drizzle-orm";
import { withTenant, type Db } from "../client";
import { demoCopies, demoLinks } from "../schema";

/**
 * Tells the links when their copies were last used, for the Director's list,
 * and puts right a copy that missed its link's new end.
 */
export async function syncDemoCopies(db: Db, agencyId: string): Promise<void> {
  const links = await withTenant(db, agencyId, (tx) =>
    tx
      .select({
        id: demoLinks.id,
        copyId: demoLinks.copyAgencyId,
        endsAt: demoLinks.endsAt,
        stoppedAt: demoLinks.stoppedAt,
        lastUsedAt: demoLinks.lastUsedAt,
      })
      .from(demoLinks)
      .where(isNotNull(demoLinks.copyAgencyId)),
  );
  for (const link of links) {
    const endsAt = link.stoppedAt ?? link.endsAt;
    const lastUsedAt = await syncCopy(db, link.copyId!, endsAt);
    if (!lastUsedAt || lastUsedAt.getTime() === link.lastUsedAt?.getTime()) continue;
    await withTenant(db, agencyId, (tx) =>
      tx.update(demoLinks).set({ lastUsedAt }).where(eq(demoLinks.id, link.id)),
    );
  }
}

const syncCopy = (db: Db, copyId: string, endsAt: Date) =>
  withTenant(db, copyId, async (tx) => {
    await tx
      .update(demoCopies)
      .set({ endsAt })
      .where(and(eq(demoCopies.agencyId, copyId), ne(demoCopies.endsAt, endsAt)));
    const [copy] = await tx
      .select({ lastUsedAt: demoCopies.lastUsedAt })
      .from(demoCopies)
      .where(eq(demoCopies.agencyId, copyId));
    return copy?.lastUsedAt ?? null;
  });
