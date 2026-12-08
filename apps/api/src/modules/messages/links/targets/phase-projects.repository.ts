import { Inject, Injectable } from "@nestjs/common";
import { eq, projectPhases, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";

/** A message stores a phase by its id alone; its address and its access go through its project. */
@Injectable()
export class PhaseProjectsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async projectOf(agencyId: string, phaseId: string): Promise<string | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ projectId: projectPhases.projectId })
        .from(projectPhases)
        .where(eq(projectPhases.id, phaseId)),
    );
    return row?.projectId ?? null;
  }
}
