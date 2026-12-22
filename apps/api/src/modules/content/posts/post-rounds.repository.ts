import { contentApprovalRounds, desc, eq, type TenantTx } from "@cpsdesk/db";
import { personName, type RoundRow } from "../../approvals/approval-round";

/** A post's approval rounds with who asked and who answered, newest first. */
export async function roundsOf(tx: TenantTx, postId: string): Promise<RoundRow[]> {
  return tx
    .select({
      round: contentApprovalRounds,
      askedBy: personName(contentApprovalRounds.askedBy),
      askedUser: personName(contentApprovalRounds.askedUserId),
      answeredBy: personName(contentApprovalRounds.answeredBy),
    })
    .from(contentApprovalRounds)
    .where(eq(contentApprovalRounds.postId, postId))
    .orderBy(desc(contentApprovalRounds.askedAt), desc(contentApprovalRounds.id));
}
