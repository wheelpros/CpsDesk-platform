import { Body, Controller, Get, Param, Post, Put } from "@nestjs/common";
import {
  createOwnReportSchema,
  updateOwnReportSchema,
  type ActivityReport,
  type CreatedReport,
  type CreateOwnReport,
  type UnfinishedActivities,
  type UpdateOwnReport,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { OwnReportsService } from "./own-reports.service";

@Controller("activity-reports")
export class OwnReportsController {
  constructor(private readonly ownReports: OwnReportsService) {}

  /** What "Bring unfinished work" adds to a new report. */
  @Get("unfinished")
  unfinished(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<UnfinishedActivities> {
    return this.ownReports.unfinished(agency.id, session.user);
  }

  /** A draft of the viewer's own; files and sending follow on it. */
  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createOwnReportSchema)) input: CreateOwnReport,
  ): Promise<CreatedReport> {
    return this.ownReports.create(agency.id, session.user, input);
  }

  @Put(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateOwnReportSchema)) input: UpdateOwnReport,
  ): Promise<ActivityReport> {
    return this.ownReports.update(agency.id, session.user, id, input);
  }
}
