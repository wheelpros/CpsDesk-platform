import { Body, Controller, Param, Put } from "@nestjs/common";
import { muteChatSchema, type ChatSummary, type MuteChat } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { MuteService } from "./mute.service";

@Controller("messages/chats/:chatId/mute")
export class MuteController {
  constructor(private readonly mutes: MuteService) {}

  @Put()
  mute(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Param("chatId") chatId: string,
    @Body(new ZodPipe(muteChatSchema)) input: MuteChat,
  ): Promise<ChatSummary> {
    return this.mutes.mute(agency.id, auth.user, chatId, input);
  }
}
