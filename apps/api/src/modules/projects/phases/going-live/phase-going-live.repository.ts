import { Inject, Injectable } from "@nestjs/common";
import {
  activeAgencyIds,
  and,
  eq,
  isNull,
  projectPhases,
  sql,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import type { Waiting } from "../../../../core/jobs/going-live-schedule";
import { phaseGoesLiveAt } from "../../project-scope";
import { claimClientNotice } from "../client-notice.repository";

/** Phases waiting for their time, whose client hasn't been told yet. */
@Injectable()
export class PhaseGoingLiveRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  agencyIds(): Promise<string[]> {
    return activeAgencyIds(this.db);
  }

  async waiting(agencyId: string, from: Date, to: Date, id?: string): Promise<Waiting[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: projectPhases.id,
          goesLiveAt: sql`${phaseGoesLiveAt}`.mapWith(projectPhases.createdAt),
        })
        .from(projectPhases)
        .where(
          and(
            id ? eq(projectPhases.id, id) : undefined,
            eq(projectPhases.status, "published"),
            isNull(projectPhases.clientNotifiedAt),
            sql`${phaseGoesLiveAt} between ${from} and ${to}`,
          ),
        ),
    );
    return rows as Waiting[];
  }

  claim(agencyId: string, phaseId: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, (tx) => claimClientNotice(tx, agencyId, phaseId, actor));
  }
}
