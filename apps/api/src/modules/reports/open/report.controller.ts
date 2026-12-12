import { Controller, Get, Param } from "@nestjs/common";
import type { ActivityReport } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ReportViewerService } from "../access/report-viewer";
import { ReportReader } from "./report-reader";

@Controller("activity-reports")
export class ReportController {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly reader: ReportReader,
  ) {}

  @Get(":id")
  async get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agency.id, session.user);
    return this.reader.open(agency.id, viewer, id);
  }
}
