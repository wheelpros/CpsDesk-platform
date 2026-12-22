import { Inject, Injectable, UnprocessableEntityException } from "@nestjs/common";
import { needsEstimate, type MyPhaseStatus } from "@cpsdesk/contracts";
import {
  and,
  eq,
  phaseAssignmentEvents,
  phaseAssignments,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import { recomputeCompletion } from "../phase-completion.repository";

/** What a teammate changes about their own part of a phase. Every query runs inside the agency's transaction. */
@Injectable()
export class OwnAssignmentRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The person's own assignment status, with their estimate when the phase asks
   * for one first. False when they have no assignment on the phase.
   */
  async setOwnStatus(
    agencyId: string,
    phaseId: string,
    userId: string,
    { status, estimateMinutes }: MyPhaseStatus,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const isOwnPart = and(
        eq(phaseAssignments.phaseId, phaseId),
        eq(phaseAssignments.userId, userId),
      );
      const [part] = await tx
        .select({
          requireEstimate: phaseAssignments.requireEstimate,
          estimateMinutes: phaseAssignments.estimateMinutes,
        })
        .from(phaseAssignments)
        .where(isOwnPart)
        .for("update");
      if (!part) return false;
      const asksForTime = needsEstimate(part, status);
      if (asksForTime && !estimateMinutes) {
        throw new UnprocessableEntityException("Enter estimated minutes");
      }
      await tx
        .update(phaseAssignments)
        .set({ status, ...(asksForTime && { estimateMinutes }), updatedAt: new Date() })
        .where(isOwnPart);
      await tx.insert(phaseAssignmentEvents).values({ agencyId, phaseId, userId, status });
      await recomputeCompletion(tx, phaseId);
      await recordAudit(tx, agencyId, actor, {
        action: "phase.own_status_changed",
        targetType: "phase",
        targetId: phaseId,
        after: { status },
      });
      return true;
    });
  }

  /** The person's own note on what they do. False when they have no assignment on the phase. */
  async setOwnNote(
    agencyId: string,
    phaseId: string,
    userId: string,
    workNote: string | null,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const updated = await tx
        .update(phaseAssignments)
        .set({ workNote, updatedAt: new Date() })
        .where(and(eq(phaseAssignments.phaseId, phaseId), eq(phaseAssignments.userId, userId)))
        .returning({ userId: phaseAssignments.userId });
      if (!updated.length) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "phase.own_note_changed",
        targetType: "phase",
        targetId: phaseId,
      });
      return true;
    });
  }
}
