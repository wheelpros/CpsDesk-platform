import { Inject, Injectable } from "@nestjs/common";
import {
  activityReports,
  and,
  asc,
  eq,
  inArray,
  ne,
  not,
  recordAudit,
  reportReviewers,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface OpenReview {
  id: string;
  title: string;
  status: (typeof activityReports.$inferSelect)["status"];
  authorId: string;
  authorName: string | null;
}

/** The unfinished reports someone is a reviewer of, private drafts left out. */
@Injectable()
export class ReviewWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async reviewsOf(agencyId: string, userId: string): Promise<OpenReview[]> {
    return withTenant(this.db, agencyId, (tx) => openReviewsOf(tx, userId));
  }

  /** Answers the reports the newcomer joined; nobody reviews their own. */
  async replace(agencyId: string, from: string, to: string, actor: Actor): Promise<OpenReview[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const reports = (await openReviewsOf(tx, from, true)).filter((r) => r.authorId !== to);
      if (!reports.length) return [];
      const ids = reports.map((report) => report.id);
      const added = await tx
        .insert(reportReviewers)
        .values(ids.map((reportId) => ({ agencyId, reportId, userId: to })))
        .onConflictDoNothing()
        .returning({ reportId: reportReviewers.reportId });
      await tx
        .delete(reportReviewers)
        .where(and(eq(reportReviewers.userId, from), inArray(reportReviewers.reportId, ids)));
      await tx
        .update(activityReports)
        .set({ version: sql`${activityReports.version} + 1`, updatedAt: new Date() })
        .where(inArray(activityReports.id, ids));
      const joined = new Set(added.map((row) => row.reportId));
      for (const report of reports) {
        await recordAudit(tx, agencyId, actor, {
          action: "report.reviewers_changed",
          targetType: "activity_report",
          targetId: report.id,
          after: { added: joined.has(report.id) ? [to] : [], removed: [from] },
        });
      }
      return reports.filter((report) => joined.has(report.id));
    });
  }
}

/** A report on someone's own work that they haven't sent: only they know about it. */
const ownDraft = sql`(${activityReports.createdBy} = ${activityReports.authorUserId}
  and ${activityReports.status} = 'open')`;

async function openReviewsOf(tx: TenantTx, userId: string, lock = false): Promise<OpenReview[]> {
  const mine = tx
    .select({ id: reportReviewers.reportId })
    .from(reportReviewers)
    .where(eq(reportReviewers.userId, userId));
  const query = tx
    .select({
      id: activityReports.id,
      title: activityReports.title,
      status: activityReports.status,
      authorId: activityReports.authorUserId,
      authorName: users.name,
    })
    .from(activityReports)
    .leftJoin(users, eq(users.id, activityReports.authorUserId))
    .where(
      and(inArray(activityReports.id, mine), ne(activityReports.status, "reviewed"), not(ownDraft)),
    )
    .orderBy(asc(activityReports.dueDate), asc(activityReports.id));
  return lock ? query.for("update", { of: activityReports }) : query;
}
