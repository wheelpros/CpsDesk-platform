import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ProjectBriefQuery } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  eq,
  projects,
  projectPhases,
  phaseAssignments,
  phaseTeammates,
  users,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { phaseIsLive, phaseScope, projectScope } from "../project-scope";
import type { StaffViewer } from "../project-viewer";

const summary = {
  id: projects.id,
  title: projects.title,
  status: projects.status,
  endDate: projects.endDate,
};
const milestone = {
  id: projectPhases.id,
  title: projectPhases.title,
  dueDate: projectPhases.dueDate,
};

@Injectable()
export class ProjectBriefRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  team(agencyId: string, viewer: StaffViewer, id: string, page: number) {
    const visible = and(
      eq(projectPhases.id, id),
      projectScope(viewer),
      phaseScope(viewer),
      phaseIsLive,
    );
    const parent = eq(projects.id, projectPhases.projectId);
    const member = eq(phaseTeammates.phaseId, projectPhases.id);
    return withTenant(this.db, agencyId, async (tx) => {
      const [phase] = await tx
        .select({ id: projectPhases.id })
        .from(projectPhases)
        .innerJoin(projects, parent)
        .where(visible);
      if (!phase) return;
      const rows = await tx
        .select({
          id: users.id,
          name: users.name,
          role: users.role,
          status: phaseAssignments.status,
        })
        .from(projectPhases)
        .innerJoin(projects, parent)
        .innerJoin(phaseTeammates, member)
        .innerJoin(users, eq(users.id, phaseTeammates.userId))
        .innerJoin(
          phaseAssignments,
          and(
            eq(phaseAssignments.phaseId, projectPhases.id),
            eq(phaseAssignments.userId, users.id),
          ),
        )
        .where(visible)
        .orderBy(asc(phaseTeammates.addedAt), asc(users.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [total] = await tx
        .select({ n: count() })
        .from(projectPhases)
        .innerJoin(projects, parent)
        .innerJoin(phaseTeammates, member)
        .where(visible);
      return { rows, total: total!.n };
    });
  }

  find(agencyId: string, viewer: StaffViewer, query: ProjectBriefQuery) {
    const visible = and(eq(projects.id, query.id), projectScope(viewer));
    const published = and(visible, phaseScope(viewer), phaseIsLive);
    if (!visible || !published) throw new Error("Missing project scope");
    return withTenant(this.db, agencyId, async (tx) => {
      const [project] = await tx.select(summary).from(projects).where(visible);
      if (!project) return;
      const milestones = await milestonePage(tx, published, query.page);
      return { project, ...milestones };
    });
  }
}

async function milestonePage(tx: TenantTx, published: SQL, page: number) {
  const parent = eq(projects.id, projectPhases.projectId);
  const rows = await tx
    .select(milestone)
    .from(projectPhases)
    .innerJoin(projects, parent)
    .where(published)
    .orderBy(asc(projectPhases.dueDate), asc(projectPhases.id))
    .limit(PAGE_SIZE)
    .offset(offsetOf(page));
  const [total] = await tx
    .select({ n: count() })
    .from(projectPhases)
    .innerJoin(projects, parent)
    .where(published);
  return { rows, total: total!.n };
}
