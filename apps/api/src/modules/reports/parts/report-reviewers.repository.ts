import { and, eq, inArray, reportReviewers, type TenantTx } from "@cpsdesk/db";

export async function reviewerIdsOf(tx: TenantTx, reportId: string): Promise<string[]> {
  const rows = await tx
    .select({ id: reportReviewers.userId })
    .from(reportReviewers)
    .where(eq(reportReviewers.reportId, reportId));
  return rows.map((row) => row.id);
}

/** Makes these the report's reviewers; answers who joined and who left. */
export async function setReviewers(
  tx: TenantTx,
  agencyId: string,
  reportId: string,
  wanted: readonly string[],
): Promise<{ added: string[]; removed: string[] }> {
  const current = await reviewerIdsOf(tx, reportId);
  const added = wanted.filter((id) => !current.includes(id));
  const removed = current.filter((id) => !wanted.includes(id));
  if (removed.length) {
    await tx
      .delete(reportReviewers)
      .where(and(eq(reportReviewers.reportId, reportId), inArray(reportReviewers.userId, removed)));
  }
  if (added.length) {
    await tx
      .insert(reportReviewers)
      .values(added.map((userId) => ({ agencyId, reportId, userId })));
  }
  return { added, removed };
}
