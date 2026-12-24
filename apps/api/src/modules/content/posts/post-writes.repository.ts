import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  contentFiles,
  contentPosts,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { isStale, type SaveBase } from "../../../core/database/save-base";
import { reviewedPartChanged } from "../../approvals/approval-flow.repository";
import { postApprovalStore } from "../approval/post-approval-store.repository";
import { claimPostNotice, isPostLive } from "../going-live/post-notice.repository";
import type { WantedTeammate } from "./post-teammates.repository";
import { isClientLocked } from "./post-client-lock.repository";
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

/** "announced": saved, and this save made it live for its client for the first time. */
export type PostUpdateOutcome = "updated" | "announced" | "stale" | "client_locked" | "gone";

/** What the client approved: once any of it changes, the approval no longer covers the post. */
const REVIEWED = ["title", "caption", "link", "platform", "type", "shape"] as const;
const reviewedChanged = (before: PostRow, after: PostValues) =>
  REVIEWED.some((field) => before[field] !== after[field]);

/** "isNew" is false when an earlier try with the same key already made the post. */
export interface CreatedPostRow {
  id: string;
  isNew: boolean;
  announced: boolean;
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
        .values({
          agencyId,
          ...values,
          createdBy: actor.userId,
          idempotencyKey,
          lastSaveKey: idempotencyKey,
        })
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
        return { id: earlier!.id, isNew: false, announced: false };
      }
      await syncTeammates(tx, agencyId, made.id, teammates, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "content.created",
        targetType: "content_post",
        targetId: made.id,
        after: { title: values.title, client: values.clientAccountId, status: values.status },
      });
      const announced = await claimPostNotice(tx, agencyId, made.id, actor);
      return { id: made.id, isNew: true, announced };
    });
  }

  /** Teammates are left alone when null: the editor may not change the team. */
  async update(
    agencyId: string,
    postId: string,
    base: SaveBase,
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
      if (isStale(before, base)) return "stale";
      if (before.clientAccountId !== values.clientAccountId && (await isClientLocked(tx, postId))) {
        return "client_locked";
      }
      const wasLive = await isPostLive(tx, postId);
      await tx
        .update(contentPosts)
        .set({
          ...values,
          version: before.version + 1,
          lastSaveKey: base.saveKey ?? null,
          updatedAt: new Date(),
        })
        .where(eq(contentPosts.id, postId));
      if (reviewedChanged(before, values)) {
        await reviewedPartChanged(tx, postApprovalStore, postId);
      }
      if (teammates) await syncTeammates(tx, agencyId, postId, teammates, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "content.updated",
        targetType: "content_post",
        targetId: postId,
        before: { title: before.title, status: before.status, date: before.date },
        after: { title: values.title, status: values.status, date: values.date },
      });
      const announced = !wasLive && (await claimPostNotice(tx, agencyId, postId, actor));
      return announced ? "announced" : "updated";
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
