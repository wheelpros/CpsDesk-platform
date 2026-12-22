import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  phaseAssignments,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";

export type OwnEstimateOutcome = "saved" | "not_on_phase" | "not_in_progress";

/** A teammate's estimate of their own part of a phase, set only while it is in progress. */
@Injectable()
export class OwnPhaseEstimateRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async set(
    agencyId: string,
    phaseId: string,
    userId: string,
    estimateMinutes: number,
    actor: Actor,
  ): Promise<OwnEstimateOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const isOwnPart = and(
        eq(phaseAssignments.phaseId, phaseId),
        eq(phaseAssignments.userId, userId),
      );
      const [part] = await tx
        .select({
          status: phaseAssignments.status,
          estimateMinutes: phaseAssignments.estimateMinutes,
        })
        .from(phaseAssignments)
        .where(isOwnPart)
        .for("update");
      if (!part) return "not_on_phase";
      if (part.status !== "in_progress") return "not_in_progress";
      if (part.estimateMinutes === estimateMinutes) return "saved";
      await tx
        .update(phaseAssignments)
        .set({ estimateMinutes, updatedAt: new Date() })
        .where(isOwnPart);
      await recordAudit(tx, agencyId, actor, {
        action: "phase.own_estimate_changed",
        targetType: "phase",
        targetId: phaseId,
        before: { estimateMinutes: part.estimateMinutes },
        after: { estimateMinutes },
      });
      return "saved";
    });
  }
}
