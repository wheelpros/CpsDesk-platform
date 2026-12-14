import { ForbiddenException, Injectable } from "@nestjs/common";
import { PermissionService } from "../../../core/permissions/permission.service";
import { StaffRepository } from "../../oauth/staff.repository";
import {
  allowedReads,
  captureConsent,
  type StaffAccess,
  type StaffConsent,
  type StaffRead,
} from "./staff-policy";

interface StaffIdentity {
  agencyId: string;
  userId: string;
}

export interface StaffConnection extends StaffIdentity {
  policy: StaffAccess;
  consent: StaffConsent & StaffIdentity;
}

@Injectable()
export class StaffAccessService {
  constructor(
    private readonly staff: StaffRepository,
    private readonly permissions: PermissionService,
  ) {}

  async approve(identity: StaffIdentity, policy: StaffAccess, requested: StaffConsent) {
    const consent = captureConsent(policy, requested, await this.held(identity));
    if (!Object.keys(consent.approved).length) throw new ForbiddenException();
    return { ...consent, agencyId: identity.agencyId, userId: identity.userId };
  }

  async discover(connection: StaffConnection) {
    const { consent, agencyId, userId } = connection;
    if (consent.agencyId !== agencyId || consent.userId !== userId) throw new ForbiddenException();
    return allowedReads(connection.policy, connection.consent, await this.held(connection));
  }

  async viewer(connection: StaffConnection, operation: StaffRead) {
    const holds = (await this.discover(connection)).get(operation);
    if (!holds) throw new ForbiddenException();
    return { kind: "staff" as const, id: connection.userId, holds };
  }

  private async held({ agencyId, userId }: StaffIdentity) {
    const person = await this.staff.active(agencyId, userId);
    if (!person) throw new ForbiddenException();
    return new Set(await this.permissions.held(agencyId, person));
  }
}
