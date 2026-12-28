import type { PhaseInput } from "@cpsdesk/contracts";
import {
  and,
  asc,
  eq,
  phaseAssignments,
  phaseTeammates,
  sql,
  userPhotos,
  users,
  type TenantTx,
} from "@cpsdesk/db";

/* A phase's people and their assignments, read in the caller's agency transaction; phase-team-writes changes them. */

export type AssignmentStatus = "todo" | "in_progress" | "done";

/** Someone the phase should have, and what its editor set for them, if anything. */
export interface TeammateValues {
  userId: string;
  status?: AssignmentStatus;
  inputs?: PhaseInput[];
  assignmentNote?: string;
  requireEstimate?: boolean;
}

export interface PhaseTeammateRow {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
  inputs: PhaseInput[];
  assignmentNote: string | null;
  workNote: string | null;
  status: AssignmentStatus;
  requireEstimate: boolean;
  estimateMinutes: number | null;
}

export async function teammatesOf(tx: TenantTx, phaseId: string): Promise<PhaseTeammateRow[]> {
  return tx
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      active: sql<boolean>`${users.status} = 'active'`,
      photoSha256: userPhotos.sha256,
      inputs: phaseAssignments.inputs,
      assignmentNote: phaseAssignments.assignmentNote,
      workNote: phaseAssignments.workNote,
      status: phaseAssignments.status,
      requireEstimate: phaseAssignments.requireEstimate,
      estimateMinutes: phaseAssignments.estimateMinutes,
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
