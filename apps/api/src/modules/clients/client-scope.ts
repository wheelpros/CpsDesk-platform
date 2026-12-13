import { sql } from "@cpsdesk/db";
import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";

/**
 * Which clients a staff member sees: all of them with clients.view_all,
 * otherwise those whose team they are on.
 */
export interface ClientScope {
  viewerId: string;
  seesAll: boolean;
}

// Qualify the outer id so it cannot bind to the staff row in the subquery.
export function visibleTo(scope: ClientScope) {
  if (scope.seesAll) return undefined;
  return sql`exists (select 1 from client_staff cs
    where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${scope.viewerId})`;
}

@Injectable()
export class ClientScopeService {
  constructor(private readonly permissions: PermissionService) {}

  async of(agencyId: string, viewer: UserRow): Promise<ClientScope> {
    return {
      viewerId: viewer.id,
      seesAll: await this.permissions.can(agencyId, viewer, "clients.view_all"),
    };
  }
}
