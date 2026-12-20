import { Controller, Get, Param, Query } from "@nestjs/common";
import type { ClientChatPreview } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientChatService } from "./client-chat.service";

@Controller("messages/clients/:clientId")
export class ClientChatController {
  constructor(private readonly clientChat: ClientChatService) {}

  @Get("chat")
  preview(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("clientId") clientId: string,
    @Query("memberId") memberId: string,
  ): Promise<ClientChatPreview> {
    return this.clientChat.preview(agency.id, session.user, clientId, memberId);
  }
}
