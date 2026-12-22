import { Inject, Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  type EstimateTotal,
  type ProjectBucket,
  type ProjectListQuery,
} from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  count,
  desc,
  eq,
  ilike,
  or,
  projectMembers,
  projectPhases,
  projects,
  sql,
  storedFiles,
  users,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import { containsPattern, offsetOf } from "../../core/http/paging";
import { estimateTotal } from "./phases/estimate-total.repository";
import { phaseScope, projectBucket, projectScope } from "./project-scope";
import type { ProjectViewer } from "./project-viewer";

export type ProjectRow = typeof projects.$inferSelect;

export interface ProjectListRow {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  status: ProjectRow["status"];
  progress: number;
  bucket: ProjectBucket;
  clientId: string;
  clientName: string;
  createdBy: string | null;
  managerUserId: string | null;
}

export interface ProjectRecord {
  project: ProjectRow;
  clientName: string;
  bucket: ProjectBucket;
  image: { id: string; sha256: string } | null;
  managerName: string | null;
  members: { id: string; name: string; role: string | null }[];
  isMember: boolean;
  clientLocked: boolean;
  phaseCounts: { total: number; completed: number };
  estimate: EstimateTotal;
}

/** projects and their members. Every query runs inside the agency's transaction. */
@Injectable()
export class ProjectsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: ProjectViewer, query: ProjectListQuery) {
    const scope = projectScope(viewer);
    const filters = and(
      query.client ? eq(projects.clientAccountId, query.client) : undefined,
      query.status ? sql`${projectBucket} = ${query.status}` : undefined,
      query.q ? matches(query.q) : undefined,
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const rows: ProjectListRow[] = await tx
        .select({
          id: projects.id,
          title: projects.title,
          startDate: projects.startDate,
          endDate: projects.endDate,
          status: projects.status,
          progress: projects.progress,
          bucket: projectBucket,
          clientId: clientAccounts.id,
          clientName: clientAccounts.name,
          createdBy: projects.createdBy,
          managerUserId: projects.managerUserId,
        })
        .from(projects)
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .where(and(scope, filters))
        .orderBy(desc(projects.createdAt), desc(projects.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      // Tiles count the whole visible scope, even on an empty page of filtered results.
      const counts = tx
        .select({
          filtered: filters ? sql<number>`count(*) filter (where ${filters})::int` : count(),
          total: count(),
          active: sql<number>`count(*) filter (where ${projectBucket} = 'active')::int`,
          completed: sql<number>`count(*) filter (where ${projectBucket} = 'completed')::int`,
          upcoming: sql<number>`count(*) filter (where ${projectBucket} = 'upcoming')::int`,
        })
        .from(projects);
      // Only a text search needs client names in the aggregate.
      const [summary] = await (
        query.q
          ? counts.innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
          : counts
      ).where(scope);
      const { filtered, ...stats } = summary!;
      return { rows, total: filtered, stats };
    });
  }

  /** The project with what its page shows, or null when the viewer's scope doesn't reach it. */
  async findVisible(
    agencyId: string,
    viewer: ProjectViewer,
    id: string,
  ): Promise<ProjectRecord | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select({
          project: projects,
          clientName: clientAccounts.name,
          bucket: projectBucket,
          managerName: users.name,
        })
        .from(projects)
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .leftJoin(users, eq(users.id, projects.managerUserId))
        .where(and(eq(projects.id, id), projectScope(viewer)));
      if (!found) return null;
      const members = await membersOf(tx, id);
      const [image] = await tx
        .select({ id: storedFiles.id, sha256: storedFiles.sha256 })
        .from(storedFiles)
        .where(and(eq(storedFiles.projectId, id), eq(storedFiles.purpose, "project_image")));
      const [phases] = await tx
        .select({
          total: count(),
          completed: sql<number>`count(*) filter (where ${projectPhases.isComplete})::int`,
        })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(and(eq(projectPhases.projectId, id), phaseScope(viewer)));
      return {
        ...found,
        image: image ?? null,
        members,
        isMember: members.some((member) => member.id === viewer.id),
        clientLocked: await clientLocked(tx, id),
        phaseCounts: phases!,
        estimate: await estimateTotal(tx, and(eq(projectPhases.projectId, id), phaseScope(viewer))),
      };
    });
  }
}

/** Project title or client name. */
function matches(search: string) {
  const pattern = containsPattern(search);
  return or(ilike(projects.title, pattern), ilike(clientAccounts.name, pattern));
}

export async function membersOf(tx: TenantTx, projectId: string) {
  return tx
    .select({ id: users.id, name: users.name, role: users.role })
    .from(projectMembers)
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .where(eq(projectMembers.projectId, projectId))
    .orderBy(asc(users.name), asc(users.id));
}

/**
 * Once the client has seen something (a published phase, or one sent for
 * their approval) or been handed a file, the project can't move to another
 * client.
 */
export async function clientLocked(tx: TenantTx, projectId: string): Promise<boolean> {
  const [row] = await tx
    .execute<{ locked: boolean }>(
      sql`select (
      exists (select 1 from project_phases p where p.project_id = ${projectId} and p.status = 'published')
      or exists (select 1 from phase_approval_rounds r join project_phases p on p.id = r.phase_id
        where p.project_id = ${projectId})
      or exists (select 1 from stored_files f where f.project_id = ${projectId} and f.purpose in ('phase_client', 'phase_client_image'))
    ) as locked`,
    )
    .then((result) => result.rows);
  return Boolean(row?.locked);
}
