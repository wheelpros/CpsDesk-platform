import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import { ReportStaffRepository } from "./report-staff.repository";

/** Who a report can be requested from, and who can review one. */
@Injectable()
export class ReportStaffService {
  constructor(
    private readonly staff: ReportStaffRepository,
    private readonly permissions: PermissionService,
  ) {}

  /** Anyone active except the person asking. */
  async peopleFor(agencyId: string, requesterId: string): Promise<UserRow[]> {
    const staff = await this.staff.active(agencyId);
    return staff.filter((person) => person.id !== requesterId);
  }

  /** The same right report-rules' mayReview checks when the review comes in. */
  async reviewersFor(agencyId: string, authorId: string): Promise<UserRow[]> {
    const others = await this.peopleFor(agencyId, authorId);
    const holders = await Promise.all([
      this.permissions.holders(agencyId, others, "reports.review"),
      this.permissions.holders(agencyId, others, "reports.create"),
    ]);
    const able = new Set(holders.flat().map((person) => person.id));
    return others.filter((person) => able.has(person.id));
  }
}
