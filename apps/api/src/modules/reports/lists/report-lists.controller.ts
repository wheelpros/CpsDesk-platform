import { Controller, Get, Query } from "@nestjs/common";
import {
  pageQuerySchema,
  teamReportsQuerySchema,
  type MyReportsPage,
  type PageQuery,
  type ReportOptions,
  type TeamReportsPage,
  type TeamReportsQuery,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ReportListsService } from "./report-lists.service";

@Controller("activity-reports")
export class ReportListsController {
  constructor(private readonly lists: ReportListsService) {}

  @Get("mine")
  mine(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ): Promise<MyReportsPage> {
    return this.lists.mine(agency.id, session.user, query.page);
  }

  @Get("team")
  team(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(teamReportsQuerySchema)) query: TeamReportsQuery,
  ): Promise<TeamReportsPage> {
    return this.lists.team(agency.id, session.user, query);
  }

  @Get("options")
  options(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<ReportOptions> {
    return this.lists.options(agency, session.user);
  }
}
