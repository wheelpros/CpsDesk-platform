import { Body, Controller, Get, Put } from "@nestjs/common";
import {
  notificationPreferencesInputSchema,
  type NotificationPreferences,
  type NotificationPreferencesInput,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { PreferencesService } from "./preferences.service";

@Controller("notifications/preferences")
export class PreferencesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<NotificationPreferences> {
    return this.preferences.get(agency.id, session.user);
  }

  @Put()
  save(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(notificationPreferencesInputSchema)) input: NotificationPreferencesInput,
  ): Promise<NotificationPreferences> {
    return this.preferences.save(agency.id, session.user, input);
  }
}
