import { ForbiddenException, Injectable } from "@nestjs/common";
import type { AccessScope } from "@cpsdesk/contracts";
import { PermissionService } from "../../../core/permissions/permission.service";
import { StaffRepository } from "../../oauth/staff.repository";
import {
  captureCeiling,
  liveAccess,
  offeredAccess,
  type AccessLimits,
  type LiveAccess,
} from "./staff-policy";

interface StaffIdentity {
  agencyId: string;
  userId: string;
}

export interface StaffConnection extends StaffIdentity, AccessLimits {}

// HTTP calls have already resolved the approval and the live permissions for this request.
export type ReadContext = StaffConnection | (StaffIdentity & { source: "mcp"; access: LiveAccess });

const closed: LiveAccess = new Map();

@Injectable()
export class StaffAccessService {
  constructor(
    private readonly staff: StaffRepository,
    private readonly permissions: PermissionService,
  ) {}

  async offered(
    identity: StaffIdentity,
    requested: readonly AccessScope[],
    allowed: readonly AccessScope[],
  ) {
    if (!requested.length || !allowed.length) return [];
    return offeredAccess(requested, allowed, await this.held(identity));
  }

  async capture(identity: StaffIdentity, chosen: readonly AccessScope[]) {
    if (!chosen.length) return {};
    const person = await this.staff.active(identity.agencyId, identity.userId);
    if (!person) throw new ForbiddenException();
    return captureCeiling(
      chosen,
      new Set(await this.permissions.held(identity.agencyId, person)),
      person.role,
    );
  }

  async discover(connection: StaffConnection) {
    if (!Object.keys(connection.approved).length) return closed;
    const person = await this.staff.active(connection.agencyId, connection.userId);
    if (!person) throw new ForbiddenException();
    return liveAccess(
      connection,
      new Set(await this.permissions.held(connection.agencyId, person)),
      person.role,
    );
  }

  async forRead(connection: ReadContext) {
    return "source" in connection ? connection.access : this.discover(connection);
  }

  async viewer(connection: ReadContext, scope: AccessScope) {
    const holds = (await this.forRead(connection)).get(scope);
    if (!holds) throw new ForbiddenException();
    return { kind: "staff" as const, id: connection.userId, holds };
  }

  private async held({ agencyId, userId }: StaffIdentity) {
    const person = await this.staff.active(agencyId, userId);
    if (!person) throw new ForbiddenException();
    return new Set(await this.permissions.held(agencyId, person));
  }
}
