import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  contentTeammates,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { PostTeammateRow } from "./post-teammates";

type OwnChange = { status: PostTeammateRow["status"] } | { workNote: string | null };

/** What a teammate changes about their own part of a post: nobody sets it for them. */
@Injectable()
export class OwnPartRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** False when the person isn't on the post. */
  async set(
    agencyId: string,
    postId: string,
    userId: string,
    change: OwnChange,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const updated = await tx
        .update(contentTeammates)
        .set({ ...change, updatedAt: new Date() })
        .where(and(eq(contentTeammates.postId, postId), eq(contentTeammates.userId, userId)))
        .returning({ userId: contentTeammates.userId });
      if (!updated.length) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "status" in change ? "content.own_status_changed" : "content.own_note_changed",
        targetType: "content_post",
        targetId: postId,
        after: "status" in change ? { status: change.status } : undefined,
      });
      return true;
    });
  }
}
