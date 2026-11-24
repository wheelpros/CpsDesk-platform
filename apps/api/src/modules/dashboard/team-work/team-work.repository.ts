import { Inject, Injectable } from "@nestjs/common";
import type { AssignmentStatus } from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  count,
  eq,
  phaseAssignments,
  projectPhases,
  projects,
  sql,
  userPhotos,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { phaseScope, projectScope } from "../../projects/project-scope";
import type { StaffViewer } from "../../projects/project-viewer";
import { assignmentHistory, type AssignmentEventRow } from "../trend/assignment-history.repository";

export interface TeamPhaseRow {
  phaseId: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  title: string;
  dueDate: string | null;
  isComplete: boolean;
  createdAt: Date;
}

export interface TeamAssignmentRow {
  phaseId: string;
  userId: string;
  name: string;
  role: string | null;
  photoSha256: string | null;
  status: AssignmentStatus;
}

export interface TeamSnapshot {
  phases: TeamPhaseRow[];
  assignments: TeamAssignmentRow[];
  projects: number;
  history: AssignmentEventRow[];
}

/**
 * Every phase the viewer may see, its active people and their own statuses,
 * read in one transaction so the three agree.
 */
@Injectable()
export class TeamWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async snapshot(agencyId: string, viewer: StaffViewer): Promise<TeamSnapshot> {
    const visible = and(projectScope(viewer), phaseScope(viewer));
    return withTenant(this.db, agencyId, async (tx) => {
      const phases = await tx
        .select({
          phaseId: projectPhases.id,
          projectId: projects.id,
          projectTitle: projects.title,
          clientName: clientAccounts.name,
          title: projectPhases.title,
          dueDate: sql<
            string | null
          >`coalesce(${projectPhases.dueDate}, ${projectPhases.date})::text`,
          isComplete: projectPhases.isComplete,
          createdAt: projectPhases.createdAt,
        })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .where(visible);
      // Deactivated people stay on a phase but no longer count towards it (D-02).
      const assignments = await tx
        .select({
          phaseId: phaseAssignments.phaseId,
          userId: users.id,
          name: users.name,
          role: users.role,
          photoSha256: userPhotos.sha256,
          status: phaseAssignments.status,
        })
        .from(phaseAssignments)
        .innerJoin(users, eq(users.id, phaseAssignments.userId))
        .innerJoin(projectPhases, eq(projectPhases.id, phaseAssignments.phaseId))
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
        .where(and(visible, eq(users.status, "active")))
        .orderBy(asc(users.name), asc(users.id));
      const [projectCount] = await tx
        .select({ n: count() })
        .from(projects)
        .where(projectScope(viewer));
      const history = await assignmentHistory(tx, visible);
      return { phases, assignments, projects: projectCount!.n, history };
    });
  }
}
