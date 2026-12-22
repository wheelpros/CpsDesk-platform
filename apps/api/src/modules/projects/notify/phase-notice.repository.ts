import { Inject, Injectable } from "@nestjs/common";
import {
  clientAccounts,
  desc,
  eq,
  phaseApprovalRounds,
  projectPhases,
  projects,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

/** What people are told about a phase the client can see, and who hears it. */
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
          authorId: projectPhases.createdBy,
        })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .innerJoin(clientAccounts, eq(clientAccounts.id, projects.clientAccountId))
        .where(eq(projectPhases.id, phaseId)),
    );
    return found ?? null;
  }

  /** Who asked the client last, and whom they asked. */
  async lastAsk(agencyId: string, phaseId: string) {
    const [round] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          askedById: phaseApprovalRounds.askedBy,
          askedUserId: phaseApprovalRounds.askedUserId,
        })
        .from(phaseApprovalRounds)
        .where(eq(phaseApprovalRounds.phaseId, phaseId))
        .orderBy(desc(phaseApprovalRounds.askedAt))
        .limit(1),
    );
    return round ?? null;
  }
}
