import { Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import { PermissionService } from "../../../core/permissions/permission.service";
import { AudienceRepository } from "./audience.repository";

/** Who a notice about some kind of work should reach. */
@Injectable()
export class AudienceService {
  constructor(
    private readonly people: AudienceRepository,
    private readonly permissions: PermissionService,
  ) {}

  /** Active staff who hold the permission today. */
  async staffWith(agencyId: string, permission: Permission): Promise<string[]> {
    const staff = await this.people.activeStaff(agencyId);
    const holders = await this.permissions.holders(agencyId, staff, permission);
    return holders.map((person) => person.id);
  }
}
