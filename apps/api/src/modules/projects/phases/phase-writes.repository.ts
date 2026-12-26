import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  projectPhases,
  recordAudit,
  storedFiles,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { reviewedPartChanged } from "../../approvals/approval-flow.repository";
import { phaseApprovalStore } from "./approval/phase-approval-store.repository";
import { isStale, type SaveBase } from "../../../core/database/save-base";
import { claimClientNotice } from "./client-notice.repository";
import { recomputeCompletion } from "./phase-completion.repository";
import { addTeammates, syncTeammates } from "./phase-team-writes.repository";
import type { TeammateValues } from "./phase-teammates.repository";
import type { PhaseRow } from "./phases.repository";

export interface PhaseValues {
  title: string;
  link: string | null;
  description: string;
  date: string | null;
  time: string | null;
  dueDate: string | null;
  priority: PhaseRow["priority"];
  notes: string | null;
  status: PhaseRow["status"];
}

/** "announced": saved, and this save made it live for the client for the first time. */
export type PhaseUpdateOutcome = "updated" | "announced" | "stale" | "gone";

export interface CreatedPhaseRow {
  id: string;
  /** False when an earlier try with the same key already made the phase. */
  isNew: boolean;
  announced: boolean;
}

/** What the client approved: once any of it changes, the approval no longer covers the phase. */
const reviewedChanged = (before: PhaseRow, after: PhaseValues) =>
  before.title !== after.title ||
  (before.description ?? "") !== after.description ||
  before.link !== after.link;

/** Changes to phases and their teams. Every query runs inside the agency's transaction. */
@Injectable()
export class PhaseWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(
    agencyId: string,
    projectId: string,
    values: PhaseValues,
    teammates: readonly TeammateValues[],
    idempotencyKey: string | undefined,
    actor: Actor,
  ): Promise<CreatedPhaseRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [made] = await tx
        .insert(projectPhases)
        .values({
          agencyId,
          projectId,
          ...values,
          createdBy: actor.userId,
          idempotencyKey,
          lastSaveKey: idempotencyKey,
        })
        .onConflictDoNothing()
        .returning({ id: projectPhases.id });
      if (!made) {
        const [earlier] = await tx
          .select({ id: projectPhases.id })
          .from(projectPhases)
          .where(
            and(
              eq(projectPhases.projectId, projectId),
              eq(projectPhases.createdBy, actor.userId!),
              eq(projectPhases.idempotencyKey, idempotencyKey!),
            ),
          );
        return { id: earlier!.id, isNew: false, announced: false };
      }
      await addTeammates(tx, agencyId, made.id, teammates, actor);
      await recomputeCompletion(tx, made.id);
      await recordAudit(tx, agencyId, actor, {
        action: "phase.created",
        targetType: "phase",
        targetId: made.id,
        after: { projectId, title: values.title, status: values.status, date: values.date },
      });
      const announced = await claimClientNotice(tx, agencyId, made.id, actor);
      return { id: made.id, isNew: true, announced };
    });
  }

  async update(
    agencyId: string,
    phaseId: string,
    base: SaveBase,
    values: PhaseValues,
    teammates: readonly TeammateValues[],
    actor: Actor,
  ): Promise<PhaseUpdateOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select()
        .from(projectPhases)
        .where(eq(projectPhases.id, phaseId))
        .for("update");
      if (!before) return "gone";
      if (isStale(before, base)) return "stale";
      await tx
        .update(projectPhases)
        .set({
          ...values,
          version: before.version + 1,
          lastSaveKey: base.saveKey ?? null,
          updatedAt: new Date(),
        })
        .where(eq(projectPhases.id, phaseId));
      if (reviewedChanged(before, values)) {
        await reviewedPartChanged(tx, phaseApprovalStore, phaseId);
      }
      await syncTeammates(tx, agencyId, phaseId, teammates, actor);
      await recomputeCompletion(tx, phaseId);
      await recordAudit(tx, agencyId, actor, {
        action: "phase.updated",
        targetType: "phase",
        targetId: phaseId,
        before: { title: before.title, status: before.status, date: before.date },
        after: { title: values.title, status: values.status, date: values.date },
      });
      const announced = await claimClientNotice(tx, agencyId, phaseId, actor);
      return announced ? "announced" : "updated";
    });
  }

  /** Removes the phase and its team; returns the stored objects to erase after the commit. */
  async delete(agencyId: string, phaseId: string, actor: Actor): Promise<string[] | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select()
        .from(projectPhases)
        .where(eq(projectPhases.id, phaseId))
        .for("update");
      if (!found) return null;
      const files = await tx
        .select({ key: storedFiles.storageKey })
        .from(storedFiles)
        .where(eq(storedFiles.phaseId, phaseId));
      // Recorded first, while the phase can still name its project's client.
      await recordAudit(tx, agencyId, actor, {
        action: "phase.deleted",
        targetType: "phase",
        targetId: phaseId,
        before: { projectId: found.projectId, title: found.title, files: files.length },
      });
      await tx.delete(projectPhases).where(eq(projectPhases.id, phaseId));
      return files.map((file) => file.key);
    });
  }
}
