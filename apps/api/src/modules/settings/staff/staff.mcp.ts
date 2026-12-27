import { Injectable } from "@nestjs/common";
import {
  departmentsInput,
  departmentsOutput,
  staffListInput,
  staffListOutput,
} from "@cpsdesk/contracts";
import { pageFrom, pageOfItems } from "../../../core/http/paging";
import { isUuid } from "../../../core/http/not-found";
import { readTool } from "../../mcp/registry/read-tool";
import { DepartmentsService } from "../departments/departments.service";
import { StaffService } from "./staff.service";

@Injectable()
export class StaffReads {
  constructor(
    private readonly staff: StaffService,
    private readonly departments: DepartmentsService,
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
    ];
  }
}
