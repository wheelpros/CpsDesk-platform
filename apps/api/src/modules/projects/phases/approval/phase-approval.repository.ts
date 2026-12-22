import { Inject, Injectable } from "@nestjs/common";
import type { AnswerApproval } from "@cpsdesk/contracts";
import {
  and,
  asc,
  eq,
  inArray,
  isNull,
  phaseApprovalRounds,
  projectPhases,
  recordAudit,
  storedFiles,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import type { ApprovalOutcome } from "../../../approvals/approval-outcome";
import { CLIENT_FILE_PURPOSES } from "../../files/project-file-purposes";

/**
 * Asking a client to approve a phase, taking the ask back, and the client's
 * answer. Each locks the phase first, so two answers can't both win.
 */
@Injectable()
export class PhaseApprovalRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async ask(
    agencyId: string,
    phaseId: string,
    { note, askedUserId }: { note: string | null; askedUserId: string | null },
    actor: Actor,
  ): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const phase = await lockPhase(tx, phaseId);
      if (!phase) return "gone";
      if (phase.approval === "pending") return "conflict";
      const files = await tx
        .select({ id: storedFiles.id })
        .from(storedFiles)
        .where(
          and(eq(storedFiles.phaseId, phaseId), inArray(storedFiles.purpose, CLIENT_FILE_PURPOSES)),
        )
        .orderBy(asc(storedFiles.createdAt), asc(storedFiles.id));
      await tx.insert(phaseApprovalRounds).values({
        agencyId,
        phaseId,
        askedBy: actor.userId,
        askedUserId,
        note,
        phaseVersion: phase.version,
        snapshot: {
          title: phase.title,
          description: phase.description,
          link: phase.link,
          fileIds: files.map((file) => file.id),
        },
      });
      await tx
        .update(projectPhases)
        .set({ approval: "pending", approvalBefore: phase.approval })
        .where(eq(projectPhases.id, phaseId));
      await recordAudit(tx, agencyId, actor, {
        action: "phase.approval_asked",
        targetType: "phase",
        targetId: phaseId,
      });
      return "done";
    });
  }

  /** Puts approval back to what it was before the ask; the round stays as history. */
  async withdraw(agencyId: string, phaseId: string, actor: Actor): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const phase = await lockPhase(tx, phaseId);
      if (!phase) return "gone";
      if (phase.approval !== "pending") return "conflict";
      await closeOpenRound(tx, phaseId, { outcome: "withdrawn", answeredBy: actor.userId });
      await tx
        .update(projectPhases)
        .set({ approval: phase.approvalBefore, approvalBefore: null })
        .where(eq(projectPhases.id, phaseId));
      await recordAudit(tx, agencyId, actor, {
        action: "phase.approval_withdrawn",
        targetType: "phase",
        targetId: phaseId,
      });
      return "done";
    });
  }

  /** The first answer wins; a later one finds nothing pending. */
  async answer(
    agencyId: string,
    phaseId: string,
    { answer, comment }: AnswerApproval,
    actor: Actor,
  ): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const phase = await lockPhase(tx, phaseId);
      if (!phase) return "gone";
      if (phase.approval !== "pending") return "conflict";
      await closeOpenRound(tx, phaseId, { outcome: answer, answeredBy: actor.userId, comment });
      await tx
        .update(projectPhases)
        .set({ approval: answer, approvalBefore: null })
        .where(eq(projectPhases.id, phaseId));
      await recordAudit(tx, agencyId, actor, {
        action: "phase.approval_answered",
        targetType: "phase",
        targetId: phaseId,
        after: { answer },
      });
      return "done";
    });
  }
}

async function lockPhase(tx: TenantTx, phaseId: string) {
  const [phase] = await tx
    .select()
    .from(projectPhases)
    .where(eq(projectPhases.id, phaseId))
    .for("update");
  return phase ?? null;
}

async function closeOpenRound(
  tx: TenantTx,
  phaseId: string,
  end: Pick<typeof phaseApprovalRounds.$inferInsert, "outcome" | "answeredBy" | "comment">,
) {
  await tx
    .update(phaseApprovalRounds)
    .set({ ...end, answeredAt: new Date() })
    .where(and(eq(phaseApprovalRounds.phaseId, phaseId), isNull(phaseApprovalRounds.outcome)));
}
