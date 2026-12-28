import { Inject, Injectable } from "@nestjs/common";
import type { AssignmentStatus, PhaseInput } from "@cpsdesk/contracts";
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
import { missingPhaseInputs, phaseInputFacts } from "../../projects/phases/own-part/phase-missing";
import { phaseScope, projectScope } from "../../projects/project-scope";
import type { StaffViewer } from "../../projects/project-viewer";
import type { ReportViewer } from "../../reports/access/report-viewer";
import { teamReports, type TeamReportRow } from "../reports/team-reports.repository";
import { assignmentHistory, type AssignmentEventRow } from "../trend/assignment-history.repository";
import {
  teamNewLeads,
  teamPosts,
  type TeamLeadRow,
  type TeamPostPartRow,
  type TeamPostRow,
} from "./team-other-tasks.repository";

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
  /** What they still have to add. */
  missing: PhaseInput[];
}

/** Which kinds of work beyond phases the viewer may see; leads may be only their own. */
export interface TeamReach {
  content: boolean;
  leads: "all" | "own" | "none";
  /** Null for someone who can't open the team's reports. */
  reportsAs: ReportViewer | null;
}

export interface TeamSnapshot {
  phases: TeamPhaseRow[];
  assignments: TeamAssignmentRow[];
  posts: TeamPostRow[];
  postParts: TeamPostPartRow[];
  leads: TeamLeadRow[];
  reports: TeamReportRow[];
  projects: number;
  history: AssignmentEventRow[];
}

/**
 * Every phase the viewer may see, its active people and their own statuses,
 * with the posts, new leads and reports within reach, read in one transaction so they agree.
 */
@Injectable()
export class TeamWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async snapshot(agencyId: string, viewer: StaffViewer, reach: TeamReach): Promise<TeamSnapshot> {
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
      // Deactivated people stay on a phase but no longer count towards it.
      const assignments = await tx
        .select({
          phaseId: phaseAssignments.phaseId,
          userId: users.id,
          name: users.name,
          role: users.role,
          photoSha256: userPhotos.sha256,
          status: phaseAssignments.status,
          inputs: phaseAssignments.inputs,
          facts: phaseInputFacts,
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
      const { posts, parts } = reach.content
        ? await teamPosts(tx, viewer)
        : { posts: [], parts: [] };
      const leads =
        reach.leads === "none"
          ? []
          : await teamNewLeads(tx, reach.leads === "own" ? viewer.id : null);
      return {
        phases,
        assignments: assignments.map(({ inputs, facts, ...row }) => ({
          ...row,
          missing: missingPhaseInputs(inputs, facts),
        })),
        posts,
        postParts: parts,
        leads,
        reports: reach.reportsAs ? await teamReports(tx, reach.reportsAs) : [],
        projects: projectCount!.n,
        history,
      };
    });
  }
}
