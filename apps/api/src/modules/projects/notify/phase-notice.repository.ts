import { Inject, Injectable } from "@nestjs/common";
import { clientAccounts, eq, projectPhases, projects, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

/** What the client is told about a phase that went live, and who on the client side hears it. */
@Injectable()
export class PhaseNoticeRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async of(agencyId: string, phaseId: string) {
    const [found] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          phase: projectPhases.title,
          project: projects.title,
          projectId: projects.id,
          clientOwnerId: clientAccounts.ownerUserId,
        })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .where(eq(projectPhases.id, phaseId)),
    );
    return found ?? null;
  }
}
