import {
  and,
  asc,
  eq,
  inArray,
  phaseAssignmentEvents,
  phaseAssignments,
  phaseTeammates,
  recordAudit,
  sql,
  userPhotos,
  users,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";

/* A phase's people and their assignments, read and changed in the caller's agency transaction. */

export interface TeammateValues {
  userId: string;
}

export interface PhaseTeammateRow {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
  workNote: string | null;
  status: "todo" | "in_progress" | "done";
}

export async function teammatesOf(tx: TenantTx, phaseId: string): Promise<PhaseTeammateRow[]> {
  return tx
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      active: sql<boolean>`${users.status} = 'active'`,
      photoSha256: userPhotos.sha256,
      workNote: phaseAssignments.workNote,
      status: phaseAssignments.status,
    })
    .from(phaseTeammates)
    .innerJoin(users, eq(users.id, phaseTeammates.userId))
    .innerJoin(
      phaseAssignments,
      and(
        eq(phaseAssignments.phaseId, phaseTeammates.phaseId),
        eq(phaseAssignments.userId, phaseTeammates.userId),
      ),
    )
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(eq(phaseTeammates.phaseId, phaseId))
    .orderBy(asc(phaseTeammates.addedAt), asc(users.name));
}

/**
 * Adds teammates with their assignments, and records who is new: only they
 * will hear "you were added to a phase".
 */
export async function addTeammates(
  tx: TenantTx,
  agencyId: string,
  phaseId: string,
  teammates: readonly TeammateValues[],
  actor: Actor,
) {
  if (!teammates.length) return;
  await tx
    .insert(phaseTeammates)
    .values(teammates.map(({ userId }) => ({ agencyId, phaseId, userId })))
    .onConflictDoNothing();
  const added = await tx
    .insert(phaseAssignments)
    .values(teammates.map(({ userId }) => ({ agencyId, phaseId, userId })))
    .onConflictDoNothing()
    .returning({ userId: phaseAssignments.userId, status: phaseAssignments.status });
  if (added.length) {
    await tx
      .insert(phaseAssignmentEvents)
      .values(added.map(({ userId, status }) => ({ agencyId, phaseId, userId, status })));
  }
  await recordAudit(tx, agencyId, actor, {
    action: "phase.teammates_added",
    targetType: "phase",
    targetId: phaseId,
    after: { userIds: teammates.map((t) => t.userId) },
  });
}

export async function syncTeammates(
  tx: TenantTx,
  agencyId: string,
  phaseId: string,
  teammates: readonly TeammateValues[],
  actor: Actor,
) {
  const current = (
    await tx
      .select({ id: phaseTeammates.userId })
      .from(phaseTeammates)
      .where(eq(phaseTeammates.phaseId, phaseId))
  ).map((row) => row.id);
  const wanted = teammates.map((t) => t.userId);
  const leaving = current.filter((id) => !wanted.includes(id));
  if (leaving.length) {
    await tx
      .delete(phaseTeammates)
      .where(and(eq(phaseTeammates.phaseId, phaseId), inArray(phaseTeammates.userId, leaving)));
  }
  await addTeammates(
    tx,
    agencyId,
    phaseId,
    teammates.filter((t) => !current.includes(t.userId)),
    actor,
  );
}
