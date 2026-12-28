import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type PhaseListQuery, type PhaseVisibility } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  eq,
  lt,
  phaseTeammates,
  projectPhases,
  projects,
  sql,
  storedFiles,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { nextMonth } from "../months";
import { isOnPhase, phaseScope, phaseVisibility } from "../project-scope";
import type { ProjectViewer } from "../project-viewer";
import type { RoundRow } from "../../approvals/approval-round";
import { phaseRoundsOf } from "./approval/phase-rounds.repository";
import { teammatesOf, type PhaseTeammateRow } from "./phase-teammates.repository";

export type PhaseRow = typeof projectPhases.$inferSelect;
export type StoredFileRow = typeof storedFiles.$inferSelect;

export interface PhaseRecord {
  phase: PhaseRow;
  visibility: PhaseVisibility;
  files: StoredFileRow[];
  teammates: PhaseTeammateRow[];
  rounds: RoundRow[];
  position: { index: number; total: number; previousId: string | null; nextId: string | null };
}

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
          isOnPhase: isOnPhase(viewer.id),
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
        rounds: await phaseRoundsOf(tx, phaseId),
        position: {
          index: at + 1,
          total: order.length,
          previousId: order[at - 1]?.id ?? null,
          nextId: order[at + 1]?.id ?? null,
        },
      };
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
