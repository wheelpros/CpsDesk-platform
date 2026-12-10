import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from "@nestjs/common";
import {
  createOwnReportSchema,
  requestReportsSchema,
  updateOwnReportSchema,
  updatePlanSchema,
  type ActivityReport,
  type CreatedReport,
  type CreateOwnReport,
  type RequestedReports,
  type RequestReports,
  type UnfinishedActivities,
  type UpdateOwnReport,
  type UpdatePlan,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { PlanService } from "./plan.service";

@Controller("activity-reports")
export class PlanController {
  constructor(private readonly plans: PlanService) {}

  /** What "Bring unfinished work" adds to a new report. */
  @Get("unfinished")
  unfinished(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<UnfinishedActivities> {
    return this.plans.unfinished(agency.id, session.user);
  }

  /** A draft of the viewer's own; files and sending follow on it. */
  @Post()
  createOwn(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createOwnReportSchema)) input: CreateOwnReport,
  ): Promise<CreatedReport> {
    return this.plans.createOwn(agency.id, session.user, input);
  }

  @Post("requests")
  request(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(requestReportsSchema)) input: RequestReports,
    @CurrentActor() actor: Actor,
  ): Promise<RequestedReports> {
    return this.plans.request(agency, session.user, input, actor);
  }

  @Put(":id")
  updateOwn(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateOwnReportSchema)) input: UpdateOwnReport,
  ): Promise<ActivityReport> {
    return this.plans.updateOwn(agency.id, session.user, id, input);
  }

  @Put(":id/plan")
  updatePlan(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updatePlanSchema)) input: UpdatePlan,
    @CurrentActor() actor: Actor,
  ): Promise<ActivityReport> {
    return this.plans.updatePlan(agency, session.user, id, input, actor);
  }

  /** Takes a request back, or deletes an own draft. */
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async withdraw(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.plans.withdraw(agency.id, session.user, id, actor);
  }
}
