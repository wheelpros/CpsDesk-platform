import {
  and,
  asc,
  eq,
  inArray,
  isNull,
  phaseApprovalRounds,
  projectPhases,
  storedFiles,
  sql,
  type TenantTx,
} from "@cpsdesk/db";
import type { ApprovalStore } from "../../../approvals/approval-flow.repository";
import { CLIENT_FILE_PURPOSES } from "../../files/project-file-purposes";

/** Where phases keep their approval. Every phase has a client: its project's. */
export const phaseApprovalStore: ApprovalStore = {
  names: { action: "phase", targetType: "phase" },

  async lock(tx, phaseId) {
    const [phase] = await tx
      .select({
        version: projectPhases.version,
        approval: projectPhases.approval,
        approvalBefore: projectPhases.approvalBefore,
      })
      .from(projectPhases)
      .where(eq(projectPhases.id, phaseId))
      .for("update");
    return phase ? { ...phase, hasClient: true } : null;
  },

  async setApproval(tx, phaseId, approval) {
    await tx.update(projectPhases).set(approval).where(eq(projectPhases.id, phaseId));
  },

  async openRound(tx, phaseId, { itemVersion, ...round }) {
    const snapshot = await snapshotOf(tx, phaseId);
    await tx
      .insert(phaseApprovalRounds)
      .values({ ...round, phaseId, phaseVersion: itemVersion, snapshot });
  },

  async currentRound(tx, phaseId) {
    const [round] = await tx
      .select({ id: phaseApprovalRounds.id, revision: phaseApprovalRounds.revision })
      .from(phaseApprovalRounds)
      .where(openRoundOf(phaseId));
    return round ?? null;
  },

  async closeRound(tx, phaseId, end) {
    await tx
      .update(phaseApprovalRounds)
      .set({ ...end, answeredAt: new Date() })
      .where(openRoundOf(phaseId));
  },

  async reviseRound(tx, phaseId) {
    await tx
      .update(phaseApprovalRounds)
      .set({
        snapshot: await snapshotOf(tx, phaseId),
        revision: sql`${phaseApprovalRounds.revision} + 1`,
        revisedAt: new Date(),
      })
      .where(openRoundOf(phaseId));
  },
};

const openRoundOf = (phaseId: string) =>
  and(eq(phaseApprovalRounds.phaseId, phaseId), isNull(phaseApprovalRounds.outcome));

async function snapshotOf(tx: TenantTx, phaseId: string) {
  const [phase] = await tx
    .select({
      title: projectPhases.title,
      description: projectPhases.description,
      link: projectPhases.link,
    })
    .from(projectPhases)
    .where(eq(projectPhases.id, phaseId));
  const files = await tx
    .select({ id: storedFiles.id })
    .from(storedFiles)
    .where(
      and(eq(storedFiles.phaseId, phaseId), inArray(storedFiles.purpose, CLIENT_FILE_PURPOSES)),
    )
    .orderBy(asc(storedFiles.createdAt), asc(storedFiles.id));
  return { ...phase!, fileIds: files.map((file) => file.id) };
}
