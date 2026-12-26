import {
  and,
  asc,
  contentApprovalRounds,
  contentFiles,
  contentPosts,
  eq,
  isNull,
  sql,
  type TenantTx,
} from "@cpsdesk/db";
import type { ApprovalStore } from "../../approvals/approval-flow.repository";

/** Where posts keep their approval. */
export const postApprovalStore: ApprovalStore = {
  names: { action: "content", targetType: "content_post" },

  async lock(tx, postId) {
    const [post] = await tx
      .select({
        version: contentPosts.version,
        approval: contentPosts.approval,
        approvalBefore: contentPosts.approvalBefore,
        clientId: contentPosts.clientAccountId,
      })
      .from(contentPosts)
      .where(eq(contentPosts.id, postId))
      .for("update");
    if (!post) return null;
    const { clientId, ...item } = post;
    return { ...item, hasClient: clientId !== null };
  },

  async setApproval(tx, postId, approval) {
    await tx.update(contentPosts).set(approval).where(eq(contentPosts.id, postId));
  },

  async openRound(tx, postId, { itemVersion, ...round }) {
    const snapshot = await snapshotOf(tx, postId);
    await tx
      .insert(contentApprovalRounds)
      .values({ ...round, postId, postVersion: itemVersion, snapshot });
  },

  async currentRound(tx, postId) {
    const [round] = await tx
      .select({ id: contentApprovalRounds.id, revision: contentApprovalRounds.revision })
      .from(contentApprovalRounds)
      .where(openRoundOf(postId));
    return round ?? null;
  },

  async closeRound(tx, postId, end) {
    await tx
      .update(contentApprovalRounds)
      .set({ ...end, answeredAt: new Date() })
      .where(openRoundOf(postId));
  },

  async reviseRound(tx, postId) {
    await tx
      .update(contentApprovalRounds)
      .set({
        snapshot: await snapshotOf(tx, postId),
        revision: sql`${contentApprovalRounds.revision} + 1`,
        revisedAt: new Date(),
      })
      .where(openRoundOf(postId));
  },
};

const openRoundOf = (postId: string) =>
  and(eq(contentApprovalRounds.postId, postId), isNull(contentApprovalRounds.outcome));

async function snapshotOf(tx: TenantTx, postId: string) {
  const [post] = await tx
    .select({ title: contentPosts.title, caption: contentPosts.caption, link: contentPosts.link })
    .from(contentPosts)
    .where(eq(contentPosts.id, postId));
  const images = await tx
    .select({ id: contentFiles.id })
    .from(contentFiles)
    .where(and(eq(contentFiles.postId, postId), eq(contentFiles.purpose, "image")))
    .orderBy(asc(contentFiles.position), asc(contentFiles.createdAt));
  return { ...post!, imageIds: images.map((image) => image.id) };
}
