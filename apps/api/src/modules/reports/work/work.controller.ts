import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Post, Put } from "@nestjs/common";
import {
  activityWorkSchema,
  endOfDaySchema,
  plannedActivitySchema,
  type ActivityReport,
  type ActivityWork,
  type EndOfDay,
  type PlannedActivity,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { WorkService } from "./work.service";

@Controller("activity-reports/:id")
export class WorkController {
  constructor(private readonly work: WorkService) {}

  @Post("activities")
  addActivity(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(plannedActivitySchema)) input: PlannedActivity,
  ): Promise<ActivityReport> {
    return this.work.addActivity(agency.id, session.user, id, input);
  }

  @Put("activities/:activityId")
  saveWork(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("activityId") activityId: string,
    @Body(new ZodPipe(activityWorkSchema)) input: ActivityWork,
  ): Promise<ActivityReport> {
    return this.work.saveWork(agency.id, session.user, id, activityId, input);
  }

  @Delete("activities/:activityId")
  removeActivity(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("activityId") activityId: string,
  ): Promise<ActivityReport> {
    return this.work.removeActivity(agency.id, session.user, id, activityId);
  }

  @Put("end-of-day")
  saveEndOfDay(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(endOfDaySchema)) input: EndOfDay,
  ): Promise<ActivityReport> {
    return this.work.saveEndOfDay(agency.id, session.user, id, input);
  }

  @Post("send")
  @HttpCode(HttpStatus.OK)
  send(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<ActivityReport> {
    return this.work.send(agency.id, session.user, id, actor);
  }
}
