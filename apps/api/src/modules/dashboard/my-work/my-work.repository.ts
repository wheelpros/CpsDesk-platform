import { Inject, Injectable } from "@nestjs/common";
import type { AssignmentStatus } from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  eq,
  phaseAssignments,
  projectPhases,
  projects,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { phaseScope, projectScope } from "../../projects/project-scope";
import type { StaffViewer } from "../../projects/project-viewer";

export interface MyPhaseRow {
  phaseId: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  title: string;
  dueDate: string | null;
  myStatus: AssignmentStatus;
}

/** The phases a person is assigned to, inside the projects and drafts they may see. */
@Injectable()
export class MyWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async mine(agencyId: string, viewer: StaffViewer): Promise<MyPhaseRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          phaseId: projectPhases.id,
          projectId: projects.id,
          projectTitle: projects.title,
          clientName: clientAccounts.name,
          title: projectPhases.title,
          dueDate: sql<
            string | null
          >`coalesce(${projectPhases.dueDate}, ${projectPhases.date})::text`,
          myStatus: phaseAssignments.status,
        })
        .from(phaseAssignments)
        .innerJoin(projectPhases, eq(projectPhases.id, phaseAssignments.phaseId))
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .where(
          and(eq(phaseAssignments.userId, viewer.id), projectScope(viewer), phaseScope(viewer)),
        ),
    );
  }
}
