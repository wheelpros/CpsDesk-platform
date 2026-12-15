import { Inject, Injectable } from "@nestjs/common";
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
import { DB } from "../../../core/database/database.module";
import { recomputeCompletion } from "./phase-completion.repository";
import type { PhaseTeammateRow } from "./phase-teammates.repository";

/** What a teammate changes about their own part of a phase. Every query runs inside the agency's transaction. */
@Injectable()
export class OwnAssignmentRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The person's own assignment status. False when they have no assignment on the phase. */
  async setOwnStatus(
    agencyId: string,
    phaseId: string,
    userId: string,
    status: PhaseTeammateRow["status"],
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const updated = await tx
        .update(phaseAssignments)
        .set({ status, updatedAt: new Date() })
        .where(and(eq(phaseAssignments.phaseId, phaseId), eq(phaseAssignments.userId, userId)))
        .returning({ userId: phaseAssignments.userId });
      if (!updated.length) return false;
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
