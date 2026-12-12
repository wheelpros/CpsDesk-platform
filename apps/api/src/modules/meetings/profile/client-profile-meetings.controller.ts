import { Controller, Get, Param, Query } from "@nestjs/common";
import { meetingsQuerySchema, type MeetingList, type MeetingsQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MeetingsService } from "../staff/meetings.service";

/** The Appointments section of a client's profile. */
@Controller("clients/:id/meetings")
export class ClientProfileMeetingsController {
  constructor(private readonly meetings: MeetingsService) {}

  @Get()
  @RequirePermission("clients.details")
  between(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Query(new ZodPipe(meetingsQuerySchema)) query: MeetingsQuery,
  ): Promise<MeetingList> {
    return this.meetings.ofClient(agency.id, session.user, id, query);
  }
}
