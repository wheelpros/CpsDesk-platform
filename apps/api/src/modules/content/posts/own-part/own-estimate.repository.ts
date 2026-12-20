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
import { DB } from "../../../../core/database/database.module";

export type OwnEstimateOutcome = "saved" | "not_on_post" | "not_in_progress";

/** A teammate's estimate of their own work, set only while it is in progress. */
@Injectable()
export class OwnEstimateRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async set(
    agencyId: string,
    postId: string,
    userId: string,
    estimateMinutes: number,
    actor: Actor,
  ): Promise<OwnEstimateOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const isOwnPart = and(
        eq(contentTeammates.postId, postId),
        eq(contentTeammates.userId, userId),
      );
      const [part] = await tx
        .select({
          status: contentTeammates.status,
          estimateMinutes: contentTeammates.estimateMinutes,
        })
        .from(contentTeammates)
        .where(isOwnPart)
        .for("update");
      if (!part) return "not_on_post";
      if (part.status !== "in_progress") return "not_in_progress";
      if (part.estimateMinutes === estimateMinutes) return "saved";
      await tx
        .update(contentTeammates)
        .set({ estimateMinutes, updatedAt: new Date() })
        .where(isOwnPart);
      await recordAudit(tx, agencyId, actor, {
        action: "content.own_estimate_changed",
        targetType: "content_post",
        targetId: postId,
        before: { estimateMinutes: part.estimateMinutes },
        after: { estimateMinutes },
      });
      return "saved";
    });
  }
}
