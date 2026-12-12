import { Body, Controller, Get, Put } from "@nestjs/common";
import {
  messageSettingsSchema,
  type MessageSettings,
  type MessageSettingsInput,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MessageSettingsService } from "./message-settings.service";

@Controller("messages/settings")
export class MessageSettingsController {
  constructor(private readonly settings: MessageSettingsService) {}

  @Get()
  get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
  ): Promise<MessageSettings> {
    return this.settings.get(agency.id, auth.user);
  }

  @Put()
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Body(new ZodPipe(messageSettingsSchema)) input: MessageSettingsInput,
  ): Promise<MessageSettings> {
    return this.settings.update(agency.id, auth.user, input);
  }
}
