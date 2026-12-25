import { ForbiddenException, Injectable } from "@nestjs/common";
import { isClientScope, type AccessScope } from "@cpsdesk/contracts";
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
  clientAccountId?: string;
}

export interface StaffConnection extends StaffIdentity, AccessLimits {}

// HTTP calls have already resolved the approval and the live permissions for this request.
export type ReadContext = StaffConnection | (StaffIdentity & { source: "mcp"; access: LiveAccess });

const ownerOnly = new Set<AccessScope>([
  "my_team:read",
  "my_team:write",
  "my_notifications:read",
  "my_notifications:write",
  "my_announcements:read",
  "my_responses:write",
  "my_bookings:read",
  "my_company:write",
]);
const closed: LiveAccess = new Map();

@Injectable()
export class StaffAccessService {
  constructor(
    private readonly staff: StaffRepository,
    private readonly permissions: PermissionService,
  ) {}

  private async clientAreas(identity: StaffIdentity, areas: readonly AccessScope[]) {
    const person = await this.staff.account(identity.agencyId, identity.userId);
    if (!person || person.kind !== "client" || person.clientAccountId !== identity.clientAccountId)
      throw new ForbiddenException();
    return areas.filter(
      (scope) => isClientScope(scope) && (person.owner === person.id || !ownerOnly.has(scope)),
    );
  }
  async offered(
    identity: StaffIdentity,
    requested: readonly AccessScope[],
    allowed: readonly AccessScope[],
  ) {
    if (!requested.length || !allowed.length) return [];
    if (identity.clientAccountId)
      return this.clientAreas(
        identity,
        requested.filter((s) => allowed.includes(s)),
      );
    return offeredAccess(requested, allowed, await this.held(identity));
  }

  async capture(identity: StaffIdentity, chosen: readonly AccessScope[]) {
    if (identity.clientAccountId) {
      const current = await this.clientAreas(identity, chosen);
      if (current.length !== chosen.length) throw new ForbiddenException();
      return Object.fromEntries(current.map((scope) => [scope, []]));
    }
    if (!chosen.length) return {};
    const person = await this.staff.active(identity.agencyId, identity.userId);
    if (!person) throw new ForbiddenException();
    return captureCeiling(
      chosen,
      new Set(await this.permissions.held(identity.agencyId, person)),
      person.role,
    );
  }

  async discover(connection: StaffConnection): Promise<LiveAccess> {
    if (connection.clientAccountId) {
      const scopes = await this.clientAreas(
        connection,
        connection.allowed.filter((scope) => connection.approved[scope]),
      );
      return new Map(scopes.map((scope) => [scope, new Set<never>()]));
    }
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

  /** The person as the portal's own services take them, narrowed to what the area may use. */
  async person(connection: ReadContext, scope: AccessScope) {
    const { holds } = await this.viewer(connection, scope);
    const person = await this.staff.active(connection.agencyId, connection.userId);
    if (!person) throw new ForbiddenException();
    return { ...person, approvedPermissions: holds };
  }

  private async held({ agencyId, userId }: StaffIdentity) {
    const person = await this.staff.active(agencyId, userId);
    if (!person) throw new ForbiddenException();
    return new Set(await this.permissions.held(agencyId, person));
  }
}
