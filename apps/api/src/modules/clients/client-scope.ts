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
