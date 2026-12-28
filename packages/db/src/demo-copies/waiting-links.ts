import { and, asc, eq, isNotNull, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { withTenant, type Db } from "../client";
import { demoLinks } from "../schema";

const columns = {
  id: demoLinks.id,
  agencyId: demoLinks.agencyId,
  visitorName: demoLinks.visitorName,
  company: demoLinks.company,
  businessType: demoLinks.businessType,
  copySubdomain: demoLinks.copySubdomain,
  copyAgencyId: demoLinks.copyAgencyId,
  endsAt: demoLinks.endsAt,
};

/** What the demo keeper needs to know about a link. */
export type DemoLinkWork = Pick<typeof demoLinks.$inferSelect, keyof typeof columns>;

/** The oldest link still waiting for its copy, a half-made one included. */
export async function nextLinkToMake(db: Db, agencyId: string): Promise<DemoLinkWork | null> {
  const waiting = and(
    isNull(demoLinks.readyAt),
    isNull(demoLinks.failedAt),
    isNull(demoLinks.stoppedAt),
    isNull(demoLinks.deleteRequestedAt),
  );
  const [link] = await linksWhere(db, agencyId, waiting, 1);
  return link ?? null;
}

/** Links whose copy is no longer wanted: deleted, failed, or ended longer ago than copies are kept. */
export function linksToClear(db: Db, agencyId: string, keptDays: number): Promise<DemoLinkWork[]> {
  const endedAt = sql`least(${demoLinks.endsAt}, ${demoLinks.stoppedAt})`;
  const keptLongEnough = lt(endedAt, sql`now() - make_interval(days => ${keptDays})`);
  const hasSpentCopy = and(
    isNotNull(demoLinks.copyAgencyId),
    or(isNotNull(demoLinks.failedAt), keptLongEnough),
  );
  return linksWhere(db, agencyId, or(isNotNull(demoLinks.deleteRequestedAt), hasSpentCopy));
}

const linksWhere = (db: Db, agencyId: string, condition: SQL | undefined, limit = 100) =>
  withTenant(db, agencyId, (tx) =>
    tx
      .select(columns)
      .from(demoLinks)
      .where(condition)
      .orderBy(asc(demoLinks.createdAt))
      .limit(limit),
  );

const updateLink = (db: Db, link: DemoLinkWork, set: Partial<typeof demoLinks.$inferInsert>) =>
  withTenant(db, link.agencyId, (tx) =>
    tx.update(demoLinks).set(set).where(eq(demoLinks.id, link.id)),
  );

export async function markLinkReady(db: Db, link: DemoLinkWork): Promise<void> {
  await updateLink(db, link, { readyAt: new Date() });
}

export async function markLinkFailed(db: Db, link: DemoLinkWork): Promise<void> {
  await updateLink(db, link, { failedAt: new Date() });
}

/** Forgets a visitor for good. Only a link its Director deleted, and whose copy is gone. */
export async function forgetDeletedLink(db: Db, link: DemoLinkWork): Promise<void> {
  await withTenant(db, link.agencyId, (tx) =>
    tx
      .delete(demoLinks)
      .where(
        and(
          eq(demoLinks.id, link.id),
          isNotNull(demoLinks.deleteRequestedAt),
          isNull(demoLinks.copyAgencyId),
        ),
      ),
  );
}
