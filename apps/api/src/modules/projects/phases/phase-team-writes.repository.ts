import {
  and,
  eq,
  inArray,
  ne,
  phaseAssignmentEvents,
  phaseAssignments,
  phaseTeammates,
  recordAudit,
  sql,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import type { AssignmentStatus, TeammateValues } from "./phase-teammates.repository";

/**
 * Adds teammates with their assignments, starting where the editor put them,
 * and records who is new: only they will hear "you were added to a phase".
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
    .values(
      teammates.map(({ userId, status, inputs, assignmentNote, requireEstimate }) => ({
        agencyId,
        phaseId,
        userId,
        status: status ?? "todo",
        inputs: inputs ?? [],
        assignmentNote: assignmentNote || null,
        requireEstimate: requireEstimate ?? false,
      })),
    )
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

/**
 * Makes the phase's people exactly these. Those who stay keep their note and
 * estimate, and their status unless the editor set a new one.
 */
export async function syncTeammates(
  tx: TenantTx,
  agencyId: string,
  phaseId: string,
  teammates: readonly TeammateValues[],
  actor: Actor,
) {
  const rows = await tx
    .select({ id: phaseAssignments.userId, status: phaseAssignments.status })
    .from(phaseAssignments)
    .where(eq(phaseAssignments.phaseId, phaseId));
  const current = new Map(rows.map((row) => [row.id, row.status]));
  const wanted = new Set(teammates.map((t) => t.userId));
  const leaving = [...current.keys()].filter((id) => !wanted.has(id));
  if (leaving.length) {
    await tx
      .delete(phaseTeammates)
      .where(and(eq(phaseTeammates.phaseId, phaseId), inArray(phaseTeammates.userId, leaving)));
  }
  await addTeammates(
    tx,
    agencyId,
    phaseId,
    teammates.filter((t) => !current.has(t.userId)),
    actor,
  );
  const moved = teammates.flatMap(({ userId, status }) =>
    status && current.has(userId) && status !== current.get(userId) ? [{ userId, status }] : [],
  );
  await setStatuses(tx, agencyId, phaseId, moved, actor);
  await setInputs(tx, phaseId, teammates);
  await askForEstimates(tx, phaseId, teammates);
  await setAssignmentNotes(tx, phaseId, teammates);
}

/** What each person fills in. Left as it was for anyone the editor didn't say. */
async function setInputs(tx: TenantTx, phaseId: string, teammates: readonly TeammateValues[]) {
  for (const { userId, inputs } of teammates) {
    if (!inputs) continue;
    await tx
      .update(phaseAssignments)
      .set({ inputs })
      .where(and(eq(phaseAssignments.phaseId, phaseId), eq(phaseAssignments.userId, userId)));
  }
}

/** What each person is asked to do. Left as it was for anyone the editor didn't say. */
async function setAssignmentNotes(
  tx: TenantTx,
  phaseId: string,
  teammates: readonly TeammateValues[],
) {
  for (const { userId, assignmentNote } of teammates) {
    if (assignmentNote === undefined) continue;
    await tx
      .update(phaseAssignments)
      .set({ assignmentNote: assignmentNote || null })
      .where(
        and(
          eq(phaseAssignments.phaseId, phaseId),
          eq(phaseAssignments.userId, userId),
          sql`${phaseAssignments.assignmentNote} is distinct from ${assignmentNote || null}`,
        ),
      );
  }
}

/** Who must estimate before starting. Left as it was for anyone the editor didn't say. */
async function askForEstimates(
  tx: TenantTx,
  phaseId: string,
  teammates: readonly TeammateValues[],
) {
  for (const requireEstimate of [true, false]) {
    const ids = teammates
      .filter((teammate) => teammate.requireEstimate === requireEstimate)
      .map((teammate) => teammate.userId);
    if (!ids.length) continue;
    await tx
      .update(phaseAssignments)
      .set({ requireEstimate })
      .where(
        and(
          eq(phaseAssignments.phaseId, phaseId),
          inArray(phaseAssignments.userId, ids),
          ne(phaseAssignments.requireEstimate, requireEstimate),
        ),
      );
  }
}

/** The editor's new status for people already on the phase, kept in their history. */
async function setStatuses(
  tx: TenantTx,
  agencyId: string,
  phaseId: string,
  moved: readonly { userId: string; status: AssignmentStatus }[],
  actor: Actor,
) {
  if (!moved.length) return;
  // At most one update per status. History below still records every person.
  const updatedAt = new Date();
  for (const status of new Set(moved.map((move) => move.status))) {
    const ids = moved.filter((move) => move.status === status).map((move) => move.userId);
    await tx
      .update(phaseAssignments)
      .set({ status, updatedAt })
      .where(and(eq(phaseAssignments.phaseId, phaseId), inArray(phaseAssignments.userId, ids)));
  }
  await tx
    .insert(phaseAssignmentEvents)
    .values(moved.map(({ userId, status }) => ({ agencyId, phaseId, userId, status })));
  await recordAudit(tx, agencyId, actor, {
    action: "phase.team_status_set",
    targetType: "phase",
    targetId: phaseId,
    after: { statuses: moved.map(({ userId, status }) => ({ userId, status })) },
  });
}
