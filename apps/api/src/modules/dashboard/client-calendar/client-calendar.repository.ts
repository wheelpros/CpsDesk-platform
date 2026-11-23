import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, projectPhases, projects, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { phaseScope, projectScope } from "../../projects/project-scope";
import type { ClientViewer } from "../../projects/project-viewer";

/**
 * The live phases of the client's own projects between two days: the same
 * rule as the client's project pages, so a draft or a phase whose day hasn't
 * come never shows.
 */
@Injectable()
export class ClientCalendarRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async between(agencyId: string, viewer: ClientViewer, from: string, to: string) {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          phaseId: projectPhases.id,
          projectId: projects.id,
          projectTitle: projects.title,
          title: projectPhases.title,
          date: sql<string>`${projectPhases.date}::text`,
          time: projectPhases.time,
          isComplete: projectPhases.isComplete,
        })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(
          and(
            projectScope(viewer),
            phaseScope(viewer),
            sql`${projectPhases.date} between ${from}::date and ${to}::date`,
          ),
        )
        .orderBy(
          asc(projectPhases.date),
          sql`${projectPhases.time} asc nulls first`,
          asc(projectPhases.title),
        ),
    );
  }
}
