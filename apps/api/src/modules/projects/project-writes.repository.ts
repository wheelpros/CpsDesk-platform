import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  inArray,
  projectMembers,
  projects,
  recordAudit,
  storedFiles,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import { membersOf, clientLocked, type ProjectRow } from "./projects.repository";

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

/** "isNew" is false when an earlier try with the same key already made the project. */
export interface CreatedProjectRow {
  id: string;
  isNew: boolean;
}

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

/** Changes to projects and their members. Every query runs inside the agency's transaction. */
@Injectable()
export class ProjectWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Makes the project, or finds the one an earlier try with the same key made. */
  async create(
    agencyId: string,
    values: ProjectValues,
    memberIds: readonly string[],
    idempotencyKey: string | undefined,
    actor: Actor,
  ): Promise<CreatedProjectRow> {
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
        return { id: earlier!.id, isNew: false };
      }
      await addMembers(tx, agencyId, made.id, memberIds, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "project.created",
        targetType: "project",
        targetId: made.id,
        after: { ...pick(values), memberIds },
      });
      return { id: made.id, isNew: true };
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
        label: found.title,
        clientAccountId: found.clientAccountId,
        before: { title: found.title, clientAccountId: found.clientAccountId, files: files.length },
      });
      return files.map((file) => file.key);
    });
  }
}

/**
 * Adds members and records who is new, which is all the "you were added to
 * a project" notice will tell: people already on it hear nothing.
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
