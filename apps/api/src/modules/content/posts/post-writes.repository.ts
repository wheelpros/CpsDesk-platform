import { Inject, Injectable } from "@nestjs/common";
import {
  and,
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
import type { WantedTeammate } from "./post-teammates.repository";
import { syncTeammates } from "./post-team-writes.repository";
import type { PostRow } from "./posts.repository";

export type PostValues = Pick<
  PostRow,
  | "title"
  | "clientAccountId"
  | "platform"
  | "type"
  | "shape"
  | "caption"
  | "link"
  | "priority"
  | "dueDate"
  | "notes"
  | "date"
  | "time"
  | "status"
>;

export type PostUpdateOutcome = "updated" | "stale" | "gone";

/** What the client approved: once any of it changes, the approval no longer covers the post. */
const reviewedChanged = (before: PostRow, after: PostValues) =>
  before.title !== after.title || before.caption !== after.caption || before.link !== after.link;

/** The person asked was at the old client, so nobody at the new one could answer. */
const askAnyone = (tx: TenantTx, postId: string) =>
  tx
    .update(contentApprovalRounds)
    .set({ askedUserId: null })
    .where(and(eq(contentApprovalRounds.postId, postId), isNull(contentApprovalRounds.outcome)));

/** "isNew" is false when an earlier try with the same key already made the post. */
export interface CreatedPostRow {
  id: string;
  isNew: boolean;
}

/** Changes to posts and their teams. Every query runs inside the agency's transaction. */
@Injectable()
export class PostWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(
    agencyId: string,
    values: PostValues,
    teammates: readonly WantedTeammate[],
    idempotencyKey: string | undefined,
    actor: Actor,
  ): Promise<CreatedPostRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [made] = await tx
        .insert(contentPosts)
        .values({ agencyId, ...values, createdBy: actor.userId, idempotencyKey })
        .onConflictDoNothing()
        .returning({ id: contentPosts.id });
      if (!made) {
        const [earlier] = await tx
          .select({ id: contentPosts.id })
          .from(contentPosts)
          .where(
            and(
              eq(contentPosts.createdBy, actor.userId!),
              eq(contentPosts.idempotencyKey, idempotencyKey!),
            ),
          );
        return { id: earlier!.id, isNew: false };
      }
      await syncTeammates(tx, agencyId, made.id, teammates, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "content.created",
        targetType: "content_post",
        targetId: made.id,
        after: { title: values.title, client: values.clientAccountId, status: values.status },
      });
      return { id: made.id, isNew: true };
    });
  }

  /** Teammates are left alone when null: the editor may not change the team. */
  async update(
    agencyId: string,
    postId: string,
    version: number,
    values: PostValues,
    teammates: readonly WantedTeammate[] | null,
    actor: Actor,
  ): Promise<PostUpdateOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select()
        .from(contentPosts)
        .where(eq(contentPosts.id, postId))
        .for("update");
      if (!before) return "gone";
      if (before.version !== version) return "stale";
      const approval =
        before.approval === "approved" && reviewedChanged(before, values)
          ? "edited"
          : before.approval;
      await tx
        .update(contentPosts)
        .set({ ...values, approval, version: before.version + 1, updatedAt: new Date() })
        .where(eq(contentPosts.id, postId));
      if (before.clientAccountId !== values.clientAccountId) await askAnyone(tx, postId);
      if (teammates) await syncTeammates(tx, agencyId, postId, teammates, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "content.updated",
        targetType: "content_post",
        targetId: postId,
        before: { title: before.title, status: before.status, date: before.date },
        after: { title: values.title, status: values.status, date: values.date },
      });
      return "updated";
    });
  }

  /** Removes the post with everything on it; returns the stored objects to erase after the commit. */
  async delete(agencyId: string, postId: string, actor: Actor): Promise<string[] | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select()
        .from(contentPosts)
        .where(eq(contentPosts.id, postId))
        .for("update");
      if (!found) return null;
      const files = await tx
        .select({ key: contentFiles.storageKey })
        .from(contentFiles)
        .where(eq(contentFiles.postId, postId));
      await tx.delete(contentPosts).where(eq(contentPosts.id, postId));
      await recordAudit(tx, agencyId, actor, {
        action: "content.deleted",
        targetType: "content_post",
        targetId: postId,
        label: found.title,
        clientAccountId: found.clientAccountId,
        before: { title: found.title, client: found.clientAccountId, files: files.length },
      });
      return files.map((file) => file.key);
    });
  }
}
