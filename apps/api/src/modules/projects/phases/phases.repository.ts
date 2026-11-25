import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type PhaseListQuery, type PhaseVisibility } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  eq,
  lt,
  phaseAssignmentEvents,
  phaseAssignments,
  phaseTeammates,
  projectPhases,
  projects,
  recordAudit,
  sql,
  storedFiles,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { nextMonth } from "../months";
import { phaseScope, phaseVisibility } from "../project-scope";
import type { ProjectViewer } from "../project-viewer";
import { claimClientNotice } from "./client-notice.repository";
import { recomputeCompletion } from "./phase-completion";
import {
  addTeammates,
  syncTeammates,
  teammatesOf,
  type PhaseTeammateRow,
  type TeammateValues,
} from "./phase-teammates.repository";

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

export interface PhaseRecord {
  phase: PhaseRow;
  visibility: PhaseVisibility;
  files: StoredFileRow[];
  teammates: PhaseTeammateRow[];
  position: { index: number; total: number; previousId: string | null; nextId: string | null };
}

export type PhaseUpdateOutcome = "updated" | "stale" | "gone";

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
