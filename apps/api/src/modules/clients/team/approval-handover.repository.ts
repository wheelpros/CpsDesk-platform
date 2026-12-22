import type { NotificationParams } from "@cpsdesk/contracts";
import {
  and,
  contentApprovalRounds,
  contentPosts,
  eq,
  isNull,
  phaseApprovalRounds,
  projectPhases,
  projects,
  type TenantTx,
} from "@cpsdesk/db";

type Handed<T extends "content.awaiting_approval" | "projects.phase_awaiting_approval"> = {
  type: T;
  targetId: string;
  params: NotificationParams<T>;
};
/** An approval that came to the owner, as the notice about it. */
export type HandedApproval =
  Handed<"content.awaiting_approval"> | Handed<"projects.phase_awaiting_approval">;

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
  handover: Handover,
): Promise<HandedApproval[]> {
  return [...(await handOverPosts(tx, handover)), ...(await handOverPhases(tx, handover))];
}

async function handOverPosts(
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
  return posts.map(({ id, title }) => ({
    type: "content.awaiting_approval",
    targetId: id,
    params: { title },
  }));
}

async function handOverPhases(
  tx: TenantTx,
  { accountId, from, to }: Handover,
): Promise<HandedApproval[]> {
  const phases = await tx
    .update(phaseApprovalRounds)
    .set({ askedUserId: to })
    .from(projectPhases)
    .innerJoin(projects, eq(projects.id, projectPhases.projectId))
    .where(
      and(
        eq(projectPhases.id, phaseApprovalRounds.phaseId),
        eq(projects.clientAccountId, accountId),
        eq(phaseApprovalRounds.askedUserId, from),
        isNull(phaseApprovalRounds.outcome),
      ),
    )
    .returning({
      id: projectPhases.id,
      phase: projectPhases.title,
      project: projects.title,
      projectId: projects.id,
    });
  return phases.map(({ id, ...params }) => ({
    type: "projects.phase_awaiting_approval",
    targetId: id,
    params,
  }));
}
