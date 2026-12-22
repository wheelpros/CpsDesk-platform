import type { EstimateTotal } from "@cpsdesk/contracts";
import {
  eq,
  phaseAssignments,
  projectPhases,
  projects,
  sql,
  users,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";

/** Everyone's estimated time on the phases that match, inside the caller's agency transaction. */
export async function estimateTotal(tx: TenantTx, where: SQL | undefined): Promise<EstimateTotal> {
  const [row] = await tx
    .select({
      minutes: sql`coalesce(sum(${phaseAssignments.estimateMinutes}), 0)`.mapWith(Number),
      // Someone deactivated will never answer, so nobody waits for them.
      missing: sql<number>`count(*) filter (where ${phaseAssignments.requireEstimate}
        and ${phaseAssignments.estimateMinutes} is null and ${users.status} = 'active')::int`,
    })
    .from(phaseAssignments)
    .innerJoin(projectPhases, eq(projectPhases.id, phaseAssignments.phaseId))
    .innerJoin(projects, eq(projects.id, projectPhases.projectId))
    .innerJoin(users, eq(users.id, phaseAssignments.userId))
    .where(where);
  return row!;
}
