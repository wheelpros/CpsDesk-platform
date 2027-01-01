import { Injectable } from "@nestjs/common";
import {
  departmentsInput,
  departmentsOutput,
  staffListInput,
  staffListOutput,
  staffWorkInput,
  staffWorkOutput,
} from "@cpsdesk/contracts";
import { pageFrom, pageOfItems } from "../../../core/http/paging";
import { isUuid, notFound } from "../../../core/http/not-found";
import { readTool } from "../../mcp/registry/read-tool";
import { DepartmentsService } from "../departments/departments.service";
import { StaffLeaving } from "./handover/staff-leaving.service";
import { StaffService } from "./staff.service";

@Injectable()
export class StaffReads {
  constructor(
    private readonly staff: StaffService,
    private readonly departments: DepartmentsService,
    private readonly leaving: StaffLeaving,
  ) {}

  tools() {
    return [
      readTool(
        "list_staff",
        "List staff with their email, role, department, manager and whether they are active, invited, deactivated or their invitation has expired.",
        staffListInput,
        staffListOutput,
        async (p, query) => {
          if (query.departmentId && !isUuid(query.departmentId)) return pageOfItems([], query.page);
          const { items, total } = await this.staff.page(p.agencyId, p.userId, query);
          return pageFrom(items, total, query.page);
        },
      ),
      readTool(
        "list_departments",
        "List the agency's departments, archived ones included, and how many people are in each.",
        departmentsInput,
        departmentsOutput,
        async (p, { page }) => pageOfItems((await this.departments.list(p.agencyId)).items, page),
      ),
      readTool(
        "get_staff_work",
        "Read what a staff member holds before they are deactivated: how many clients, projects, reviews and meetings, the first few of each, and who could take them over.",
        staffWorkInput,
        staffWorkOutput,
        async ({ agencyId, userId }, { id, handOverToId: toId, page }) => {
          if (toId && !(await this.leaving.canTakeOver(agencyId, id, toId))) throw notFound();
          const { areas, successors } = await this.leaving.holdings(agencyId, userId, id, toId);
          return { areas, successors: pageOfItems(successors, page) };
        },
      ),
    ];
  }
}
