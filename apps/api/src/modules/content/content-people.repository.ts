import { Inject, Injectable } from "@nestjs/common";
import { and, asc, clientAccounts, eq, sql, users, withTenant, type Db } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { DB } from "../../core/database/database.module";
import type { StaffViewer } from "./content-viewer";

const isActiveStaff = and(eq(users.kind, "staff"), eq(users.status, "active"));

/** The clients and people the post form chooses from. */
@Injectable()
export class ContentPeopleRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Clients the viewer may write for: all with clients.view_all, otherwise those whose team they are on. */
  async clientsFor(agencyId: string, viewer: StaffViewer, id?: string) {
    const isOnTeam = sql<boolean>`exists (select 1 from client_staff cs
      where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${viewer.id})`;
    const scope = viewer.holds.has("clients.view_all") ? undefined : isOnTeam;
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name, isOnTeam })
        .from(clientAccounts)
        .where(and(scope, id ? eq(clientAccounts.id, id) : undefined))
        .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id)),
    );
  }

  /**
   * Who can work on a post: the client's team, or for a public post any
   * active staff member. Anyone else would be told about a post they can't open.
   */
  async pool(agencyId: string, clientAccountId: string | null): Promise<UserRow[]> {
    const onTeam = clientAccountId
      ? sql`exists (select 1 from client_staff cs
          where cs.client_account_id = ${clientAccountId} and cs.user_id = "users"."id")`
      : undefined;
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(isActiveStaff, onTeam))
        .orderBy(asc(users.name), asc(users.id)),
    );
  }
}
