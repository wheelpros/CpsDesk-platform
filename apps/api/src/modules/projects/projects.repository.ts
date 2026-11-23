import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ProjectBucket, type ProjectListQuery } from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  projectMembers,
  projectPhases,
  projects,
  recordAudit,
  sql,
  storedFiles,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import { containsPattern, offsetOf } from "../../core/http/paging";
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
}

export interface ProjectValues {
  clientAccountId: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  status: ProjectRow["status"];
  progress: number;
  managerUserId: string | null;
}

export type UpdateOutcome = "updated" | "stale" | "client_locked" | "gone";

const AUDIT_FIELDS = [
  "clientAccountId",
  "title",
  "startDate",
  "endDate",
  "status",
  "progress",
  "managerUserId",
] as const;

const pick = (row: ProjectValues) =>
  Object.fromEntries(AUDIT_FIELDS.map((field) => [field, row[field]]));

/** projects and their members. Every query runs inside the agency's transaction. */
@Injectable()
export class ProjectsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: ProjectViewer, query: ProjectListQuery) {
    const scope = projectScope(viewer);
    const where = and(
      scope,
      query.client ? eq(projects.clientAccountId, query.client) : undefined,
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
        .where(where)
        .orderBy(desc(projects.createdAt), desc(projects.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx
        .select({ n: count() })
        .from(projects)
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .where(where);
      const [stats] = await tx
        .select({
          total: count(),
          active: sql<number>`count(*) filter (where ${projectBucket} = 'active')::int`,
          completed: sql<number>`count(*) filter (where ${projectBucket} = 'completed')::int`,
          upcoming: sql<number>`count(*) filter (where ${projectBucket} = 'upcoming')::int`,
        })
        .from(projects)
        .where(scope);
      return { rows, total: total!.n, stats: stats! };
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
      };
    });
  }

  /** Makes the project, or finds the one an earlier try with the same key made. */
  async create(
    agencyId: string,
    values: ProjectValues,
    memberIds: readonly string[],
    idempotencyKey: string | undefined,
    actor: Actor,
  ): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [made] = await tx
        .insert(projects)
        .values({ agencyId, ...values, createdBy: actor.userId, idempotencyKey })
        .onConflictDoNothing()
        .returning({ id: projects.id });
      if (!made) {
        const [earlier] = await tx
          .select({ id: projects.id })
          .from(projects)
          .where(
            and(
              eq(projects.createdBy, actor.userId!),
              eq(projects.idempotencyKey, idempotencyKey!),
            ),
          );
        return earlier!.id;
      }
      await addMembers(tx, agencyId, made.id, memberIds, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "project.created",
        targetType: "project",
        targetId: made.id,
        after: { ...pick(values), memberIds },
      });
      return made.id;
    });
  }

  async update(
    agencyId: string,
    id: string,
    version: number,
    values: ProjectValues,
    memberIds: readonly string[],
    actor: Actor,
  ): Promise<UpdateOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx.select().from(projects).where(eq(projects.id, id)).for("update");
      if (!before) return "gone";
      if (before.version !== version) return "stale";
      if (before.clientAccountId !== values.clientAccountId && (await clientLocked(tx, id))) {
        return "client_locked";
      }
      await tx
        .update(projects)
        .set({ ...values, version: before.version + 1, updatedAt: new Date() })
        .where(eq(projects.id, id));
      const current = (await membersOf(tx, id)).map((member) => member.id);
      const leaving = current.filter((member) => !memberIds.includes(member));
      if (leaving.length) {
        await tx
          .delete(projectMembers)
          .where(and(eq(projectMembers.projectId, id), inArray(projectMembers.userId, leaving)));
      }
      const joining = memberIds.filter((member) => !current.includes(member));
      await addMembers(tx, agencyId, id, joining, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "project.updated",
        targetType: "project",
        targetId: id,
        before: { ...pick(before), memberIds: current },
        after: { ...pick(values), memberIds },
      });
      return "updated";
    });
  }

  /** Removes the project and everything under it; returns the stored objects to erase after. */
  async delete(agencyId: string, id: string, actor: Actor): Promise<string[] | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx.select().from(projects).where(eq(projects.id, id)).for("update");
      if (!found) return null;
      const files = await tx
        .select({ key: storedFiles.storageKey })
        .from(storedFiles)
        .where(eq(storedFiles.projectId, id));
      await tx.delete(projects).where(eq(projects.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "project.deleted",
        targetType: "project",
        targetId: id,
        before: { title: found.title, clientAccountId: found.clientAccountId, files: files.length },
      });
      return files.map((file) => file.key);
    });
  }
}

/** Project title or client name. */
function matches(search: string) {
  const pattern = containsPattern(search);
  return or(ilike(projects.title, pattern), ilike(clientAccounts.name, pattern));
}

async function membersOf(tx: TenantTx, projectId: string) {
  return tx
    .select({ id: users.id, name: users.name, role: users.role })
    .from(projectMembers)
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .where(eq(projectMembers.projectId, projectId))
    .orderBy(asc(users.name), asc(users.id));
}

/**
 * Adds members and records who is new, which is all the "you were added to
 * a project" notice will tell (W-16): people already on it hear nothing.
 */
async function addMembers(
  tx: TenantTx,
  agencyId: string,
  projectId: string,
  userIds: readonly string[],
  actor: Actor,
) {
  if (!userIds.length) return;
  await tx
    .insert(projectMembers)
    .values(userIds.map((userId) => ({ agencyId, projectId, userId })))
    .onConflictDoNothing();
  await recordAudit(tx, agencyId, actor, {
    action: "project.members_added",
    targetType: "project",
    targetId: projectId,
    after: { userIds },
  });
}

/**
 * Once the client has seen something (a published phase) or been handed a
 * file, the project can't move to another client (W-08).
 */
async function clientLocked(tx: TenantTx, projectId: string): Promise<boolean> {
  const [row] = await tx
    .execute<{ locked: boolean }>(
      sql`select (
      exists (select 1 from project_phases p where p.project_id = ${projectId} and p.status = 'published')
      or exists (select 1 from stored_files f where f.project_id = ${projectId} and f.purpose = 'phase_client')
    ) as locked`,
    )
    .then((result) => result.rows);
  return Boolean(row?.locked);
}
