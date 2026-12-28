import { Inject, Injectable } from "@nestjs/common";
import { offsetOf } from "../../../core/http/paging";
import {
  PAGE_SIZE,
  type AssignmentStatus,
  type EstimatedPart,
  type PhaseInput,
} from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  clientAccounts,
  eq,
  phaseAssignments,
  projectPhases,
  projects,
  sql,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { missingPhaseInputs, phaseInputFacts } from "../../projects/phases/own-part/phase-missing";
import { phaseScope, projectScope } from "../../projects/project-scope";
import type { StaffViewer } from "../../projects/project-viewer";
import type { ReportViewer } from "../../reports/access/report-viewer";
import { myReports, type MyReportRow } from "../reports/my-reports.repository";
import { assignmentHistory, type AssignmentEventRow } from "../trend/assignment-history.repository";
import { myNewLeads, myPosts, type MyLeadRow, type MyPostRow } from "./other-tasks.repository";

const phaseDue = sql<
  string | null
>`coalesce(${projectPhases.dueDate}, ${projectPhases.date})::text`;

const assignmentFields = {
  phaseId: projectPhases.id,
  projectId: projects.id,
  projectTitle: projects.title,
  title: projectPhases.title,
  dueDate: phaseDue,
  myStatus: phaseAssignments.status,
  requireEstimate: phaseAssignments.requireEstimate,
  estimateMinutes: phaseAssignments.estimateMinutes,
  inputs: phaseAssignments.inputs,
  facts: phaseInputFacts,
};

type InputFacts = Parameters<typeof missingPhaseInputs>[1];

/** What the person still has to add, in place of what tells it. */
const withMissing = <Row extends { inputs: PhaseInput[]; facts: InputFacts }>({
  inputs,
  facts,
  ...phase
}: Row) => ({ ...phase, missing: missingPhaseInputs(inputs, facts) });

async function countAssigned(tx: TenantTx, viewer: StaffViewer) {
  const [row] = await tx
    .select({ n: count() })
    .from(phaseAssignments)
    .innerJoin(projectPhases, eq(projectPhases.id, phaseAssignments.phaseId))
    .innerJoin(projects, eq(projects.id, projectPhases.projectId))
    .where(assignedTo(viewer));
  return row!.n;
}

function assignedTo(viewer: StaffViewer) {
  return and(eq(phaseAssignments.userId, viewer.id), projectScope(viewer), phaseScope(viewer));
}

export interface MyPhaseRow extends EstimatedPart {
  phaseId: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  title: string;
  dueDate: string | null;
  myStatus: AssignmentStatus;
  missing: PhaseInput[];
}

/** Which kinds of work beyond phases the person may open. */
export interface TaskReach {
  content: boolean;
  inquiries: boolean;
  /** Whoever a report waits for may open it, even with the page switched off. */
  reportsAs: ReportViewer;
}

export interface MyTaskRows {
  phases: MyPhaseRow[];
  posts: MyPostRow[];
  leads: MyLeadRow[];
  reports: MyReportRow[];
  history: AssignmentEventRow[];
}

/**
 * The phases a person is assigned to, inside the projects and drafts they
 * may see, the posts and new leads that are theirs where they may open them,
 * and the reports that wait for them.
 */
@Injectable()
export class MyWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  phaseCount(agencyId: string, viewer: StaffViewer) {
    return withTenant(this.db, agencyId, (tx) => countAssigned(tx, viewer));
  }

  phases(agencyId: string, viewer: StaffViewer, page: number) {
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select(assignmentFields)
        .from(phaseAssignments)
        .innerJoin(projectPhases, eq(projectPhases.id, phaseAssignments.phaseId))
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(assignedTo(viewer))
        .orderBy(asc(phaseDue), asc(projectPhases.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      return { rows: rows.map(withMissing), total: await countAssigned(tx, viewer) };
    });
  }

  async mine(agencyId: string, viewer: StaffViewer, reach: TaskReach): Promise<MyTaskRows> {
    const visible = assignedTo(viewer);
    return withTenant(this.db, agencyId, async (tx) => {
      const phases = await tx
        .select({ ...assignmentFields, clientName: clientAccounts.name })
        .from(phaseAssignments)
        .innerJoin(projectPhases, eq(projectPhases.id, phaseAssignments.phaseId))
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .where(visible);
      return {
        phases: phases.map(withMissing),
        posts: reach.content ? await myPosts(tx, viewer.id) : [],
        leads: reach.inquiries ? await myNewLeads(tx, viewer.id) : [],
        reports: await myReports(tx, reach.reportsAs),
        history: await assignmentHistory(tx, visible),
      };
    });
  }
}
