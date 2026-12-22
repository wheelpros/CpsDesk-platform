import { contentApprovalRounds, desc, eq, sql, type TenantTx } from "@cpsdesk/db";

export interface RoundRow {
  round: typeof contentApprovalRounds.$inferSelect;
  askedBy: string | null;
  askedUser: string | null;
  answeredBy: string | null;
}

/** A post's approval rounds with who asked and who answered, newest first. */
export async function roundsOf(tx: TenantTx, postId: string): Promise<RoundRow[]> {
  return tx
    .select({
      round: contentApprovalRounds,
      askedBy: sql<
        string | null
      >`(select u.name from users u where u.id = ${contentApprovalRounds.askedBy})`,
      askedUser: sql<
        string | null
      >`(select u.name from users u where u.id = ${contentApprovalRounds.askedUserId})`,
      answeredBy: sql<
        string | null
      >`(select u.name from users u where u.id = ${contentApprovalRounds.answeredBy})`,
    })
    .from(contentApprovalRounds)
    .where(eq(contentApprovalRounds.postId, postId))
    .orderBy(desc(contentApprovalRounds.askedAt), desc(contentApprovalRounds.id));
}
