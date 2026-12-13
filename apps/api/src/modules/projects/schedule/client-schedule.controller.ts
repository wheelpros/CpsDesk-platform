import { Controller, Get, Param, Query } from "@nestjs/common";
import { scheduleQuerySchema, type ClientSchedule, type ScheduleQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientScheduleService } from "./client-schedule.service";

@Controller("clients/:clientId/schedule")
export class ClientScheduleController {
  constructor(private readonly schedule: ClientScheduleService) {}

  @Get()
  @RequirePermission("clients.details")
  month(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("clientId") clientId: string,
    @Query(new ZodPipe(scheduleQuerySchema)) query: ScheduleQuery,
  ): Promise<ClientSchedule> {
    return this.schedule.month(agency, session.user, clientId, query);
  }
}
