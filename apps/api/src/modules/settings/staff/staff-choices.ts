import { BadRequestException, Injectable } from "@nestjs/common";
import type { StaffFields } from "@cpsdesk/contracts";
import { StaffListRepository } from "./staff-list.repository";

/** The person being edited, as they are now; null when inviting someone new. */
export interface CurrentPlacement {
  id: string;
  departmentId: string | null;
  managerId: string | null;
  managerName: string | null;
  departmentName: string | null;
}

export const reportsToLoop = () =>
  new BadRequestException({
    code: "reports_to_loop",
    message: "reportsToId: They can't report to someone who reports to them",
  });

/**
 * The department must be open (or the one they already have), and the
 * manager an active colleague who doesn't already work under them.
 */
@Injectable()
export class StaffChoices {
  constructor(private readonly list: StaffListRepository) {}

  async assertValid(agencyId: string, current: CurrentPlacement | null, input: StaffFields) {
    const { people, departments } = await this.list.options(agencyId);
    const { departmentId, reportsToId } = input;
    const department = departments.find((d) => d.id === departmentId);
    const manager = people.find((p) => p.id === reportsToId);
    const keepsDepartment = departmentId === current?.departmentId;
    if (departmentId !== null && !keepsDepartment && !department) {
      throw new BadRequestException("departmentId: Choose a department from the list");
    }
    const placement = {
      department:
        departmentId === null ? null : (department?.name ?? current?.departmentName ?? null),
      manager: reportsToId === null ? null : (manager?.name ?? current?.managerName ?? null),
    };
    if (reportsToId === null || reportsToId === current?.managerId) return placement;
    if (!manager) {
      throw new BadRequestException("reportsToId: Choose an active staff member");
    }
    if (current && (await this.wouldLoop(agencyId, current.id, reportsToId))) {
      throw reportsToLoop();
    }
    return placement;
  }

  private async wouldLoop(agencyId: string, personId: string, managerId: string) {
    if (managerId === personId) return true;
    return (await this.list.managersAbove(agencyId, managerId)).includes(personId);
  }
}
