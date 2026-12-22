import { Inject, Injectable } from "@nestjs/common";
import type { AnswerApproval } from "@cpsdesk/contracts";
import {
  and,
  asc,
  contentApprovalRounds,
  contentFiles,
  contentPosts,
  eq,
  isNull,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { ApprovalOutcome } from "../../approvals/approval-outcome";

/**
 * Asking a client to approve a post, taking the ask back, and the client's
 * answer. Each locks the post first, so two answers can't both win.
 */
@Injectable()
export class ApprovalRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async ask(
    agencyId: string,
    postId: string,
    { note, askedUserId }: { note: string | null; askedUserId: string | null },
    actor: Actor,
  ): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const post = await lockPost(tx, postId);
      if (!post?.clientAccountId) return "gone";
      if (post.approval === "pending") return "conflict";
      const images = await tx
        .select({ id: contentFiles.id })
        .from(contentFiles)
        .where(and(eq(contentFiles.postId, postId), eq(contentFiles.purpose, "image")))
        .orderBy(asc(contentFiles.position), asc(contentFiles.createdAt));
      await tx.insert(contentApprovalRounds).values({
        agencyId,
        postId,
        askedBy: actor.userId,
        askedUserId,
        note,
        postVersion: post.version,
        snapshot: {
          title: post.title,
          caption: post.caption,
          link: post.link,
          imageIds: images.map((image) => image.id),
        },
      });
      await tx
        .update(contentPosts)
        .set({ approval: "pending", approvalBefore: post.approval })
        .where(eq(contentPosts.id, postId));
      await recordAudit(tx, agencyId, actor, {
        action: "content.approval_asked",
        targetType: "content_post",
        targetId: postId,
      });
      return "done";
    });
  }

  /** Puts approval back to what it was before the ask; the round stays as history. */
  async withdraw(agencyId: string, postId: string, actor: Actor): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const post = await lockPost(tx, postId);
      if (!post) return "gone";
      if (post.approval !== "pending") return "conflict";
      await closeOpenRound(tx, postId, { outcome: "withdrawn", answeredBy: actor.userId });
      await tx
        .update(contentPosts)
        .set({ approval: post.approvalBefore, approvalBefore: null })
        .where(eq(contentPosts.id, postId));
      await recordAudit(tx, agencyId, actor, {
        action: "content.approval_withdrawn",
        targetType: "content_post",
        targetId: postId,
      });
      return "done";
    });
  }

  /** The first answer wins; a later one finds nothing pending. */
  async answer(
    agencyId: string,
    postId: string,
    clientAccountId: string,
    input: AnswerApproval,
    actor: Actor,
  ): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const post = await lockPost(tx, postId);
      if (!post || post.clientAccountId !== clientAccountId) return "gone";
      if (post.approval !== "pending") return "conflict";
      await closeOpenRound(tx, postId, {
        outcome: input.answer,
        answeredBy: actor.userId,
        comment: input.comment,
      });
      await tx
        .update(contentPosts)
        .set({ approval: input.answer, approvalBefore: null })
        .where(eq(contentPosts.id, postId));
      await recordAudit(tx, agencyId, actor, {
        action: "content.approval_answered",
        targetType: "content_post",
        targetId: postId,
        after: { answer: input.answer },
      });
      return "done";
    });
  }
}

async function lockPost(tx: TenantTx, postId: string) {
  const [post] = await tx
    .select()
    .from(contentPosts)
    .where(eq(contentPosts.id, postId))
    .for("update");
  return post ?? null;
}

async function closeOpenRound(
  tx: TenantTx,
  postId: string,
  answer: {
    outcome: "approved" | "changes_requested" | "withdrawn";
    answeredBy: string | null;
    comment?: string | null;
  },
) {
  await tx
    .update(contentApprovalRounds)
    .set({ ...answer, comment: answer.comment ?? null, answeredAt: new Date() })
    .where(and(eq(contentApprovalRounds.postId, postId), isNull(contentApprovalRounds.outcome)));
}
