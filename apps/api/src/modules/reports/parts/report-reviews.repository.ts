import {
  and,
  asc,
  desc,
  eq,
  isNull,
  reportActivityReviews,
  reportReviews,
  sql,
  type TenantTx,
} from "@cpsdesk/db";

export type ReviewRow = typeof reportReviews.$inferSelect & { changes: number };
export type Verdict = Pick<typeof reportActivityReviews.$inferSelect, "result" | "feedback">;

const changesCount = sql<number>`(select count(*)::int from report_activity_reviews v
  where v.review_id = "report_reviews"."id" and v.result = 'changes')`;

/** Every review of a report, oldest first, with how many activities it sent back. */
export async function reviewsOf(tx: TenantTx, reportId: string): Promise<ReviewRow[]> {
  const rows = await tx
    .select({ review: reportReviews, changes: changesCount })
    .from(reportReviews)
    .where(eq(reportReviews.reportId, reportId))
    .orderBy(asc(reportReviews.createdAt), asc(reportReviews.id));
  return rows.map(({ review, changes }) => ({ ...review, changes }));
}

/** The latest review that a reopening hasn't set aside. */
export async function latestStanding(tx: TenantTx, reportId: string) {
  const [latest] = await tx
    .select({ id: reportReviews.id })
    .from(reportReviews)
    .where(and(eq(reportReviews.reportId, reportId), isNull(reportReviews.reopenedAt)))
    .orderBy(desc(reportReviews.createdAt), desc(reportReviews.id))
    .limit(1);
  return latest;
}

/** What the latest review that still stands said about each activity. */
export async function standingVerdicts(
  tx: TenantTx,
  reportId: string,
): Promise<ReadonlyMap<string, Verdict>> {
  const latest = await latestStanding(tx, reportId);
  if (!latest) return new Map();
  const rows = await tx
    .select()
    .from(reportActivityReviews)
    .where(eq(reportActivityReviews.reviewId, latest.id));
  return new Map(rows.map((row) => [row.activityId, row]));
}
