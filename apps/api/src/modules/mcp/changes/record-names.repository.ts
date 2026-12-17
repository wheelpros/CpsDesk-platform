import { Inject, Injectable } from "@nestjs/common";
import { and, clientAccounts, eq, inArray, projects, users, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { withPilotTenant } from "../../oauth/pilot-tenant.repository";
import type { RecordNames } from "./record-names";

/** Names staff, clients and projects a change already checked the person can use. */
@Injectable()
export class RecordNamesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}
  async find(agencyId: string, ids: string[]): Promise<RecordNames> {
    if (!ids.length) return {};
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const staff = await tx
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(and(inArray(users.id, ids), eq(users.kind, "staff")));
      const clients = await tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .where(inArray(clientAccounts.id, ids));
      const work = await tx
        .select({ id: projects.id, name: projects.title })
        .from(projects)
        .where(inArray(projects.id, ids));
      return Object.fromEntries([...staff, ...clients, ...work].map((row) => [row.id, row.name]));
    });
  }
}
