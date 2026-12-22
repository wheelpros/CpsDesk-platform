import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ProjectBriefQuery } from "@cpsdesk/contracts";
import {
  and,
  sql,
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
import { estimateTotal } from "../phases/estimate-total.repository";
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

  // Like the dashboard trend, use the current active team. Count each phase once when
  // the last member entered their final unbroken run of "done" by the end of the week.
  async completed(
    agencyId: string,
    viewer: StaffViewer,
    zone: string,
    from: string,
    clientId?: string,
  ) {
    const start = sql`(${from}::date::timestamp at time zone ${zone})`;
    const end = sql`((${from}::date + 7)::timestamp at time zone ${zone})`;
    const finished = sql`(
      select case when count(*)=count(member.done_at) then max(member.done_at) end
      from phase_assignments a join users u on u.id=a.user_id and u.status='active'
      cross join lateral (
        select min(e.changed_at) as done_at from phase_assignment_events e
        where e.phase_id=a.phase_id and e.user_id=a.user_id and e.status='done'
          and e.changed_at < ${end}
          and e.changed_at > coalesce((
            select max(prev.changed_at) from phase_assignment_events prev
            where prev.phase_id=a.phase_id and prev.user_id=a.user_id
            and prev.status <> 'done' and prev.changed_at < ${end}
          ),'-infinity'::timestamptz)
      ) member
      where a.phase_id=project_phases.id
    )`;
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ n: count() })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(
          and(
            projectScope(viewer),
            phaseIsLive,
            clientId ? eq(projects.clientAccountId, clientId) : undefined,
            sql`exists(select 1 from phase_assignment_events e where e.phase_id=project_phases.id
          and e.status='done' and e.changed_at >= ${start} and e.changed_at < ${end})`,
            sql`${finished} >= ${start}`,
          ),
        );
      return row!.n;
    });
  }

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
          requireEstimate: phaseAssignments.requireEstimate,
          estimateMinutes: phaseAssignments.estimateMinutes,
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
      return { project, ...milestones, estimate: await estimateTotal(tx, published) };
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
