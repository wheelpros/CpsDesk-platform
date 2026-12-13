import { Controller, Get } from "@nestjs/common";
import type { MyWork } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { staffReads } from "../../../core/permissions/staff-reads";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MyWorkService } from "./my-work.service";

@Controller("dashboard/my-work")
export class MyWorkController {
  constructor(private readonly work: MyWorkService) {}

  @Get()
  @RequirePermission(staffReads.myWork)
  mine(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<MyWork> {
    return this.work.mine(agency, session.user);
  }
}
