import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type PhaseListQuery, type PhaseVisibility } from "@cpsdesk/contracts";
import {
  agencyToday,
  and,
  asc,
  count,
  eq,
  inArray,
  lt,
  phaseAssignmentEvents,
  phaseAssignments,
  phaseTeammates,
  projectPhases,
  projects,
  recordAudit,
  sql,
  storedFiles,
  userPhotos,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { phaseScope } from "../project-scope";
import type { ProjectViewer } from "../project-viewer";
import { recomputeCompletion } from "./phase-completion";

export type PhaseRow = typeof projectPhases.$inferSelect;
export type StoredFileRow = typeof storedFiles.$inferSelect;

export interface PhaseValues {
  title: string;
  link: string | null;
  description: string;
  date: string | null;
  time: string | null;
  dueDate: string | null;
  priority: PhaseRow["priority"];
  notes: string | null;
  status: PhaseRow["status"];
}

export interface TeammateValues {
  userId: string;
}

export interface PhaseTeammateRow {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
  workNote: string | null;
  status: "todo" | "in_progress" | "done";
}

export interface PhaseRecord {
  phase: PhaseRow;
  visibility: PhaseVisibility;
  files: StoredFileRow[];
  teammates: PhaseTeammateRow[];
  position: { index: number; total: number; previousId: string | null; nextId: string | null };
}

export type PhaseUpdateOutcome = "updated" | "stale" | "gone";

export const phaseVisibility = sql<PhaseVisibility>`case
  when "project_phases"."status" = 'draft' then 'draft'
  when "project_phases"."date" > ${agencyToday} then 'scheduled'
  else 'published' end`;

/** Dated phases first, by date; undated ones after, in the order they were made. */
const timeline = [
  sql`${projectPhases.date} asc nulls last`,
  asc(projectPhases.createdAt),
  asc(projectPhases.id),
];

/** project_phases, their teammates and assignments. Every query runs inside the agency's transaction. */
@Injectable()
export class PhasesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: ProjectViewer, projectId: string, query: PhaseListQuery) {
    const visible = and(eq(projectPhases.projectId, projectId), phaseScope(viewer));
    const where = and(visible, query.day ? eq(projectPhases.date, query.day) : undefined);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({
          phase: projectPhases,
          visibility: phaseVisibility,
          cover: { id: storedFiles.id, sha256: storedFiles.sha256 },
        })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .leftJoin(
          storedFiles,
          and(eq(storedFiles.phaseId, projectPhases.id), eq(storedFiles.purpose, "phase_cover")),
        )
        .where(where)
        .orderBy(...timeline)
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx
        .select({ n: count() })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(where);
      const calendar = query.month ? await monthOf(tx, visible, query.month) : [];
      return { rows, total: total!.n, calendar };
    });
  }

  async find(
    agencyId: string,
    viewer: ProjectViewer,
    projectId: string,
    phaseId: string,
  ): Promise<PhaseRecord | null> {
    const visible = and(eq(projectPhases.projectId, projectId), phaseScope(viewer));
    return withTenant(this.db, agencyId, async (tx) => {
      const order = await tx
        .select({ id: projectPhases.id })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(visible)
        .orderBy(...timeline);
      const at = order.findIndex((row) => row.id === phaseId);
      if (at < 0) return null;
      const [found] = await tx
        .select({ phase: projectPhases, visibility: phaseVisibility })
        .from(projectPhases)
        .where(eq(projectPhases.id, phaseId));
      return {
        ...found!,
        files: await tx
          .select()
          .from(storedFiles)
          .where(eq(storedFiles.phaseId, phaseId))
          .orderBy(asc(storedFiles.createdAt), asc(storedFiles.id)),
        teammates: await teammatesOf(tx, phaseId),
        position: {
          index: at + 1,
          total: order.length,
          previousId: order[at - 1]?.id ?? null,
          nextId: order[at + 1]?.id ?? null,
        },
      };
    });
  }

  async create(
    agencyId: string,
    projectId: string,
    values: PhaseValues,
    teammates: readonly TeammateValues[],
    idempotencyKey: string | undefined,
    actor: Actor,
  ): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [made] = await tx
        .insert(projectPhases)
        .values({ agencyId, projectId, ...values, createdBy: actor.userId, idempotencyKey })
        .onConflictDoNothing()
        .returning({ id: projectPhases.id });
      if (!made) {
        const [earlier] = await tx
          .select({ id: projectPhases.id })
          .from(projectPhases)
          .where(
            and(
              eq(projectPhases.projectId, projectId),
              eq(projectPhases.createdBy, actor.userId!),
              eq(projectPhases.idempotencyKey, idempotencyKey!),
            ),
          );
        return earlier!.id;
      }
      await addTeammates(tx, agencyId, made.id, teammates, actor);
      await recomputeCompletion(tx, made.id);
      await recordAudit(tx, agencyId, actor, {
        action: "phase.created",
        targetType: "phase",
        targetId: made.id,
        after: { projectId, title: values.title, status: values.status, date: values.date },
      });
      await claimClientNotice(tx, agencyId, made.id, actor);
      return made.id;
    });
  }

  async update(
    agencyId: string,
    phaseId: string,
    version: number,
    values: PhaseValues,
    teammates: readonly TeammateValues[],
    actor: Actor,
  ): Promise<PhaseUpdateOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select()
        .from(projectPhases)
        .where(eq(projectPhases.id, phaseId))
        .for("update");
      if (!before) return "gone";
      if (before.version !== version) return "stale";
      await tx
        .update(projectPhases)
        .set({ ...values, version: before.version + 1, updatedAt: new Date() })
        .where(eq(projectPhases.id, phaseId));
      await syncTeammates(tx, agencyId, phaseId, teammates, actor);
      await recomputeCompletion(tx, phaseId);
      await recordAudit(tx, agencyId, actor, {
        action: "phase.updated",
        targetType: "phase",
        targetId: phaseId,
        before: { title: before.title, status: before.status, date: before.date },
        after: { title: values.title, status: values.status, date: values.date },
      });
      await claimClientNotice(tx, agencyId, phaseId, actor);
      return "updated";
    });
  }

  /** Removes the phase and its team; returns the stored objects to erase after the commit. */
  async delete(agencyId: string, phaseId: string, actor: Actor): Promise<string[] | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select()
        .from(projectPhases)
        .where(eq(projectPhases.id, phaseId))
        .for("update");
      if (!found) return null;
      const files = await tx
        .select({ key: storedFiles.storageKey })
        .from(storedFiles)
        .where(eq(storedFiles.phaseId, phaseId));
      await tx.delete(projectPhases).where(eq(projectPhases.id, phaseId));
      await recordAudit(tx, agencyId, actor, {
        action: "phase.deleted",
        targetType: "phase",
        targetId: phaseId,
        before: { projectId: found.projectId, title: found.title, files: files.length },
      });
      return files.map((file) => file.key);
    });
  }

  /** The person's own assignment status. False when they have no assignment on the phase. */
  async setOwnStatus(
    agencyId: string,
    phaseId: string,
    userId: string,
    status: PhaseTeammateRow["status"],
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const updated = await tx
        .update(phaseAssignments)
        .set({ status, updatedAt: new Date() })
        .where(and(eq(phaseAssignments.phaseId, phaseId), eq(phaseAssignments.userId, userId)))
        .returning({ userId: phaseAssignments.userId });
      if (!updated.length) return false;
      await tx.insert(phaseAssignmentEvents).values({ agencyId, phaseId, userId, status });
      await recomputeCompletion(tx, phaseId);
      await recordAudit(tx, agencyId, actor, {
        action: "phase.own_status_changed",
        targetType: "phase",
        targetId: phaseId,
        after: { status },
      });
      return true;
    });
  }

  /** The person's own note on what they do. False when they have no assignment on the phase. */
  async setOwnNote(
    agencyId: string,
    phaseId: string,
    userId: string,
    workNote: string | null,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const updated = await tx
        .update(phaseAssignments)
        .set({ workNote, updatedAt: new Date() })
        .where(and(eq(phaseAssignments.phaseId, phaseId), eq(phaseAssignments.userId, userId)))
        .returning({ userId: phaseAssignments.userId });
      if (!updated.length) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "phase.own_note_changed",
        targetType: "phase",
        targetId: phaseId,
      });
      return true;
    });
  }

  /** Who is on the phase now, by id. */
  async teammateIds(agencyId: string, phaseId: string): Promise<string[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: phaseTeammates.userId })
        .from(phaseTeammates)
        .where(eq(phaseTeammates.phaseId, phaseId)),
    );
    return rows.map((row) => row.id);
  }
}

async function monthOf(tx: TenantTx, visible: ReturnType<typeof and>, month: string) {
  const first = `${month}-01`;
  const next = nextMonth(month);
  return tx
    .select({
      id: projectPhases.id,
      title: projectPhases.title,
      date: sql<string>`${projectPhases.date}`,
      isComplete: projectPhases.isComplete,
      visibility: phaseVisibility,
    })
    .from(projectPhases)
    .innerJoin(projects, eq(projects.id, projectPhases.projectId))
    .where(and(visible, sql`${projectPhases.date} >= ${first}::date`, lt(projectPhases.date, next)))
    .orderBy(...timeline);
}

/** The first day of the month after YYYY-MM. */
export function nextMonth(month: string): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return m === 12 ? `${year + 1}-01-01` : `${year}-${String(m + 1).padStart(2, "0")}-01`;
}

async function teammatesOf(tx: TenantTx, phaseId: string): Promise<PhaseTeammateRow[]> {
  return tx
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      active: sql<boolean>`${users.status} = 'active'`,
      photoSha256: userPhotos.sha256,
      workNote: phaseAssignments.workNote,
      status: phaseAssignments.status,
    })
    .from(phaseTeammates)
    .innerJoin(users, eq(users.id, phaseTeammates.userId))
    .innerJoin(
      phaseAssignments,
      and(
        eq(phaseAssignments.phaseId, phaseTeammates.phaseId),
        eq(phaseAssignments.userId, phaseTeammates.userId),
      ),
    )
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(eq(phaseTeammates.phaseId, phaseId))
    .orderBy(asc(phaseTeammates.addedAt), asc(users.name));
}

/**
 * Adds teammates with their assignments, and records who is new: only they
 * will hear "you were added to a phase" (W-16).
 */
async function addTeammates(
  tx: TenantTx,
  agencyId: string,
  phaseId: string,
  teammates: readonly TeammateValues[],
  actor: Actor,
) {
  if (!teammates.length) return;
  await tx
    .insert(phaseTeammates)
    .values(teammates.map(({ userId }) => ({ agencyId, phaseId, userId })))
    .onConflictDoNothing();
  const added = await tx
    .insert(phaseAssignments)
    .values(teammates.map(({ userId }) => ({ agencyId, phaseId, userId })))
    .onConflictDoNothing()
    .returning({ userId: phaseAssignments.userId, status: phaseAssignments.status });
  if (added.length) {
    await tx
      .insert(phaseAssignmentEvents)
      .values(added.map(({ userId, status }) => ({ agencyId, phaseId, userId, status })));
  }
  await recordAudit(tx, agencyId, actor, {
    action: "phase.teammates_added",
    targetType: "phase",
    targetId: phaseId,
    after: { userIds: teammates.map((t) => t.userId) },
  });
}

async function syncTeammates(
  tx: TenantTx,
  agencyId: string,
  phaseId: string,
  teammates: readonly TeammateValues[],
  actor: Actor,
) {
  const current = (
    await tx
      .select({ id: phaseTeammates.userId })
      .from(phaseTeammates)
      .where(eq(phaseTeammates.phaseId, phaseId))
  ).map((row) => row.id);
  const wanted = teammates.map((t) => t.userId);
  const leaving = current.filter((id) => !wanted.includes(id));
  if (leaving.length) {
    await tx
      .delete(phaseTeammates)
      .where(and(eq(phaseTeammates.phaseId, phaseId), inArray(phaseTeammates.userId, leaving)));
  }
  await addTeammates(
    tx,
    agencyId,
    phaseId,
    teammates.filter((t) => !current.includes(t.userId)),
    actor,
  );
}

/**
 * The client hears about a phase once, the first time a save leaves it live.
 * The claim is a conditional update in the same transaction, so two saves at
 * once can't both announce it, and unpublishing and publishing again doesn't
 * announce it twice. Sending arrives with notifications; the event is recorded now.
 */
async function claimClientNotice(tx: TenantTx, agencyId: string, phaseId: string, actor: Actor) {
  const claimed = await tx
    .update(projectPhases)
    .set({ clientNotifiedAt: new Date() })
    .where(
      and(
        eq(projectPhases.id, phaseId),
        sql`${projectPhases.clientNotifiedAt} is null`,
        eq(projectPhases.status, "published"),
        sql`(${projectPhases.date} is null or ${projectPhases.date} <= ${agencyToday})`,
      ),
    )
    .returning({ projectId: projectPhases.projectId });
  if (!claimed.length) return;
  await recordAudit(tx, agencyId, actor, {
    action: "phase.client_notified",
    targetType: "phase",
    targetId: phaseId,
    after: { projectId: claimed[0]!.projectId },
  });
}
