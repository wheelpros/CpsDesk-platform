import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { todayIn } from "../../../core/time/today-in";
import { ReportStaffService } from "../people/report-staff.service";

/** What a report's people and due day must be, beyond their shape. */
@Injectable()
export class PlanChecks {
  constructor(private readonly staff: ReportStaffService) {}

  /** Those already on the report may stay, even if they couldn't be chosen today. */
  async reviewers(
    agencyId: string,
    authorId: string,
    wanted: readonly string[],
    already: readonly string[] = [],
  ): Promise<void> {
    const joining = wanted.filter((id) => !already.includes(id));
    if (!joining.length) return;
    const able = await this.staff.reviewersFor(agencyId, authorId);
    if (!joining.every((id) => able.some((person) => person.id === id))) {
      throw new BadRequestException("Choose reviewers from the list");
    }
  }

  async people(agencyId: string, requesterId: string, wanted: readonly string[]): Promise<void> {
    const able = await this.staff.peopleFor(agencyId, requesterId);
    if (!wanted.every((id) => able.some((person) => person.id === id))) {
      throw new BadRequestException("Choose people from the list");
    }
  }

  dueDate(agency: AgencyRow, dueDate: string): void {
    if (dueDate < todayIn(agency.timeZone, new Date())) {
      throw new BadRequestException("Choose today or a later day");
    }
  }
}

export function requireRight(allowed: boolean): void {
  if (!allowed) throw new ForbiddenException("You don't have permission to do that");
}
