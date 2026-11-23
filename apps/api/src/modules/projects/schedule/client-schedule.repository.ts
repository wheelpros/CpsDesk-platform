import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  eq,
  lt,
  projectPhases,
  projects,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { nextMonth, phaseVisibility } from "../phases/phases.repository";
import { clientScope, phaseScope, projectScope } from "../project-scope";
import type { StaffViewer } from "../project-viewer";

/** A client's dated phases, as the staff profile's calendar shows them. */
@Injectable()
export class ClientScheduleRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async clientVisible(agencyId: string, viewer: StaffViewer, clientId: string): Promise<boolean> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id })
        .from(clientAccounts)
        .where(and(eq(clientAccounts.id, clientId), clientScope(viewer))),
    );
    return rows.length > 0;
  }

  /** Phases of the client's projects in the month, within the viewer's project and draft rules. */
  async month(agencyId: string, viewer: StaffViewer, clientId: string, month: string) {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: projectPhases.id,
          projectId: projects.id,
          projectTitle: projects.title,
          title: projectPhases.title,
          date: sql<string>`${projectPhases.date}`,
          time: projectPhases.time,
          visibility: phaseVisibility,
          isComplete: projectPhases.isComplete,
        })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(
          and(
            eq(projects.clientAccountId, clientId),
            projectScope(viewer),
            phaseScope(viewer),
            sql`${projectPhases.date} >= ${`${month}-01`}::date`,
            lt(projectPhases.date, nextMonth(month)),
          ),
        )
        .orderBy(
          asc(projectPhases.date),
          sql`${projectPhases.time} asc nulls last`,
          asc(projectPhases.title),
        ),
    );
  }
}
