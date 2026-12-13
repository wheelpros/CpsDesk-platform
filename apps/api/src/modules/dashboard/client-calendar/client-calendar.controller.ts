import { Controller, Get, Query } from "@nestjs/common";
import { calendarQuerySchema, type CalendarQuery, type ClientCalendar } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientCalendarService } from "./client-calendar.service";

/** Clients only: staff see a client's schedule on the client's profile instead. */
@Controller("dashboard/calendar")
export class ClientCalendarController {
  constructor(private readonly calendar: ClientCalendarService) {}

  @Get()
  between(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(calendarQuerySchema)) query: CalendarQuery,
  ): Promise<ClientCalendar> {
    return this.calendar.between(agency.id, session.user, query);
  }
}
