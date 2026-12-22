import { desc, eq, phaseApprovalRounds, type TenantTx } from "@cpsdesk/db";
import { personName, type RoundRow } from "../../../approvals/approval-round";

/** A phase's approval rounds with who asked and who answered, newest first. */
export async function phaseRoundsOf(tx: TenantTx, phaseId: string): Promise<RoundRow[]> {
  return tx
    .select({
      round: phaseApprovalRounds,
      askedBy: personName(phaseApprovalRounds.askedBy),
      askedUser: personName(phaseApprovalRounds.askedUserId),
      answeredBy: personName(phaseApprovalRounds.answeredBy),
    })
    .from(phaseApprovalRounds)
    .where(eq(phaseApprovalRounds.phaseId, phaseId))
    .orderBy(desc(phaseApprovalRounds.askedAt), desc(phaseApprovalRounds.id));
}
