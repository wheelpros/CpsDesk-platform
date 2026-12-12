import { BadRequestException, Injectable } from "@nestjs/common";
import type { UpdateStaff } from "@cpsdesk/contracts";
import { StaffListRepository } from "./staff-list.repository";

/** The person being edited, as they are now; null when inviting someone new. */
export interface CurrentPlacement {
  id: string;
  departmentId: string | null;
  managerId: string | null;
}

/**
 * The department must be open (or the one they already have), and the
 * manager an active colleague who doesn't already work under them.
 */
@Injectable()
export class StaffChoices {
  constructor(private readonly list: StaffListRepository) {}

  async assertValid(agencyId: string, current: CurrentPlacement | null, input: UpdateStaff) {
    const { people, departments } = await this.list.options(agencyId);
    const { departmentId, reportsToId } = input;
    const keepsDepartment = departmentId === current?.departmentId;
    if (departmentId && !keepsDepartment && !departments.some((d) => d.id === departmentId)) {
      throw new BadRequestException("departmentId: Choose a department from the list");
    }
    if (!reportsToId || reportsToId === current?.managerId) return;
    if (!people.some((person) => person.id === reportsToId)) {
      throw new BadRequestException("reportsToId: Choose an active staff member");
    }
    if (current && (await this.wouldLoop(agencyId, current.id, reportsToId))) {
      throw new BadRequestException({
        code: "reports_to_loop",
        message: "reportsToId: They can't report to someone who reports to them",
      });
    }
  }

  private async wouldLoop(agencyId: string, personId: string, managerId: string) {
    if (managerId === personId) return true;
    return (await this.list.managersAbove(agencyId, managerId)).includes(personId);
  }
}
