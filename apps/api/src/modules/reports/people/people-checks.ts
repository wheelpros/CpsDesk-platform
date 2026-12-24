import { BadRequestException, Injectable } from "@nestjs/common";
import type { ActivityReport } from "@cpsdesk/contracts";
import { ReportStaffService } from "./report-staff.service";

/** Whether the people chosen for a report can be on it. */
@Injectable()
export class PeopleChecks {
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

  /** The same for a report that already has reviewers. */
  reviewersOn(agencyId: string, report: ActivityReport, wanted: readonly string[]): Promise<void> {
    const already = report.reviewers.map((reviewer) => reviewer.id);
    return this.reviewers(agencyId, report.author.id, wanted, already);
  }

  async people(
    agencyId: string,
    requesterId: string,
    wanted: readonly string[],
  ): Promise<{ id: string; name: string }[]> {
    const able = await this.staff.peopleFor(agencyId, requesterId);
    if (!wanted.every((id) => able.some((person) => person.id === id))) {
      throw new BadRequestException("Choose people from the list");
    }
    return able
      .filter((person) => wanted.includes(person.id))
      .map(({ id, name }) => ({ id, name }));
  }
}
