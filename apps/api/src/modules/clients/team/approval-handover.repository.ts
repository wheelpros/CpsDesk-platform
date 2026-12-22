import { and, contentApprovalRounds, contentPosts, eq, isNull, type TenantTx } from "@cpsdesk/db";

export interface HandedApproval {
  type: "content.awaiting_approval";
  id: string;
  title: string;
}

interface Handover {
  accountId: string;
  from: string;
  to: string | null;
}

/**
 * Whoever leaves a client's team passes the approvals still waiting for them
 * to the account's owner. Runs before they are deleted, in the same
 * transaction. Answers what the owner now has to look at.
 */
export async function handOverApprovals(
  tx: TenantTx,
  { accountId, from, to }: Handover,
): Promise<HandedApproval[]> {
  const posts = await tx
    .update(contentApprovalRounds)
    .set({ askedUserId: to })
    .from(contentPosts)
    .where(
      and(
        eq(contentPosts.id, contentApprovalRounds.postId),
        eq(contentPosts.clientAccountId, accountId),
        eq(contentApprovalRounds.askedUserId, from),
        isNull(contentApprovalRounds.outcome),
      ),
    )
    .returning({ id: contentPosts.id, title: contentPosts.title });
  return posts.map((post) => ({ type: "content.awaiting_approval", ...post }));
}
