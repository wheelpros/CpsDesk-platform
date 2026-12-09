import {
  agencyToday,
  and,
  eq,
  projectPhases,
  recordAudit,
  sql,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";

/**
 * The client hears about a phase once, the first time a save leaves it live.
 * The claim is a conditional update in the same transaction, so two saves at
 * once can't both announce it, and unpublishing and publishing again doesn't
 * announce it twice. Answers whether this save is the one that announces it.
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
    .where(
      and(
        eq(projectPhases.id, phaseId),
        sql`${projectPhases.clientNotifiedAt} is null`,
        eq(projectPhases.status, "published"),
        sql`(${projectPhases.date} is null or ${projectPhases.date} <= ${agencyToday})`,
      ),
    )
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
