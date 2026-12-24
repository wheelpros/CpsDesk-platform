import {
  and,
  eq,
  isNull,
  projectPhases,
  recordAudit,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { phaseIsLive } from "../project-scope";

/**
 * The client hears about a phase once, the first time it is live.
 * The claim is a conditional update in the same transaction, so two saves at
 * once can't both announce it, and unpublishing and publishing again doesn't
 * announce it twice. Answers whether this claim is the one that announces it.
 */
export async function claimClientNotice(
  tx: TenantTx,
  agencyId: string,
  phaseId: string,
  actor: Actor,
): Promise<boolean> {
  const claimed = await tx
    .update(projectPhases)
    .set({ clientNotifiedAt: new Date() })
    .where(and(eq(projectPhases.id, phaseId), isNull(projectPhases.clientNotifiedAt), phaseIsLive))
    .returning({ projectId: projectPhases.projectId });
  if (!claimed.length) return false;
  await recordAudit(tx, agencyId, actor, {
    action: "phase.client_notified",
    targetType: "phase",
    targetId: phaseId,
    after: { projectId: claimed[0]!.projectId },
  });
  return true;
}
