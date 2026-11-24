import type { AssignmentStatus } from "@cpsdesk/contracts";
import {
  and,
  asc,
  eq,
  phaseAssignmentEvents,
  phaseAssignments,
  projectPhases,
  projects,
  users,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";

export interface AssignmentEventRow {
  phaseId: string;
  userId: string;
  status: AssignmentStatus;
  at: Date;
}

/**
 * The status history of today's active assignments that match the filter,
 * read in the caller's agency transaction. Only current assignments count,
 * so the trend's last point always agrees with the figures shown beside it.
 */
export function assignmentHistory(tx: TenantTx, where: SQL | undefined) {
  return tx
    .select({
      phaseId: phaseAssignmentEvents.phaseId,
      userId: phaseAssignmentEvents.userId,
      status: phaseAssignmentEvents.status,
      at: phaseAssignmentEvents.changedAt,
    })
    .from(phaseAssignmentEvents)
    .innerJoin(
      phaseAssignments,
      and(
        eq(phaseAssignments.phaseId, phaseAssignmentEvents.phaseId),
        eq(phaseAssignments.userId, phaseAssignmentEvents.userId),
      ),
    )
    .innerJoin(users, eq(users.id, phaseAssignments.userId))
    .innerJoin(projectPhases, eq(projectPhases.id, phaseAssignments.phaseId))
    .innerJoin(projects, eq(projects.id, projectPhases.projectId))
    .where(and(eq(users.status, "active"), where))
    .orderBy(asc(phaseAssignmentEvents.changedAt)) as Promise<AssignmentEventRow[]>;
}
