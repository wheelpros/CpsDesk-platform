import { Controller, Get } from "@nestjs/common";
import type { ReportOptions } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ReportOptionsService } from "./report-options.service";

@Controller("activity-reports")
export class ReportOptionsController {
  constructor(private readonly reportOptions: ReportOptionsService) {}

  @Get("options")
  options(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<ReportOptions> {
    return this.reportOptions.of(agency, session.user);
  }
}
