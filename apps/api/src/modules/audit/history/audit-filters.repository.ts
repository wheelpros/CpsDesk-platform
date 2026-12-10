import { Inject, Injectable } from "@nestjs/common";
import {
  asc,
  auditEvents,
  clientAccounts,
  eq,
  isNotNull,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { AuditFilters } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";

@Injectable()
export class AuditFiltersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Everyone who appears in the history, by their latest name there, and every
   * client it mentions that still exists.
   */
  options(agencyId: string): Promise<AuditFilters> {
    return withTenant(this.db, agencyId, async (tx) => {
      const latest = tx
        .selectDistinctOn([auditEvents.actorUserId], {
          id: sql<string>`${auditEvents.actorUserId}`.as("actor_id"),
          name: sql<string | null>`${auditEvents.actorName}`.as("actor_name"),
          role: sql<string | null>`${auditEvents.actorRole}`.as("actor_role"),
          company: sql<string | null>`${auditEvents.actorCompany}`.as("actor_company"),
        })
        .from(auditEvents)
        .where(isNotNull(auditEvents.actorUserId))
        .orderBy(auditEvents.actorUserId, sql`${auditEvents.createdAt} desc`)
        .as("latest");
      const people = await tx
        .select({
          id: latest.id,
          name: sql<string>`coalesce(${users.name}, ${latest.name}, '')`,
          kind: sql<
            "staff" | "client"
          >`case when ${latest.role} = 'client' then 'client' else 'staff' end`,
          role: latest.role,
          company: latest.company,
          removed: sql<boolean>`${users.id} is null`,
        })
        .from(latest)
        .leftJoin(users, eq(users.id, latest.id))
        .orderBy(sql`2`);
      const clients = await tx
        .selectDistinct({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .innerJoin(auditEvents, eq(auditEvents.clientAccountId, clientAccounts.id))
        .orderBy(asc(clientAccounts.name));
      return { people, clients };
    });
  }
}
