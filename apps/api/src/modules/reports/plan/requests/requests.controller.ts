import { Body, Controller, Param, Post, Put } from "@nestjs/common";
import {
  requestReportsSchema,
  updatePlanSchema,
  type ActivityReport,
  type RequestedReports,
  type RequestReports,
  type UpdatePlan,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../../core/audit/current-actor";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { RequestsService } from "./requests.service";

@Controller("activity-reports")
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Post("requests")
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(requestReportsSchema)) input: RequestReports,
    @CurrentActor() actor: Actor,
  ): Promise<RequestedReports> {
    return this.requests.create(agency, session.user, input, actor);
  }

  @Put(":id/plan")
  updatePlan(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updatePlanSchema)) input: UpdatePlan,
    @CurrentActor() actor: Actor,
  ): Promise<ActivityReport> {
    return this.requests.updatePlan(agency, session.user, id, input, actor);
  }
}
