import { canSetContentStatus, needsContentEstimate } from "@cpsdesk/contracts";
import {
  ConflictException,
  UnprocessableEntityException,
  Inject,
  Injectable,
} from "@nestjs/common";
import {
  and,
  contentTeammates,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import type { PostTeammateRow } from "../post-teammates.repository";

type OwnChange =
  { status: PostTeammateRow["status"]; estimateMinutes?: number } | { workNote: string | null };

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
      const where = and(eq(contentTeammates.postId, postId), eq(contentTeammates.userId, userId));
      let update = change;
      if ("status" in change) {
        const [part] = await tx
          .select({
            requireEstimate: contentTeammates.requireEstimate,
            status: contentTeammates.status,
            estimateMinutes: contentTeammates.estimateMinutes,
          })
          .from(contentTeammates)
          .where(where)
          .for("update");
        if (!part) return false;
        if (part.status === change.status) return true;
        if (!canSetContentStatus(part, change.status))
          throw new ConflictException("This status change is unavailable");
        const needsTime = change.status === "in_progress" && needsContentEstimate(part);
        if (needsTime && !change.estimateMinutes)
          throw new UnprocessableEntityException("Enter estimated minutes");
        if (!needsTime) update = { status: change.status };
      }
      const updated = await tx
        .update(contentTeammates)
        .set({ ...update, updatedAt: new Date() })
        .where(where)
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
