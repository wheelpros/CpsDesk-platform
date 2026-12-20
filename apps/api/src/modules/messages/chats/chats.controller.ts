import { Body, Controller, Get, Post } from "@nestjs/common";
import {
  openChatSchema,
  type ChatContact,
  type ChatList,
  type ChatSummary,
  type OpenChat,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { notFound } from "../../../core/http/not-found";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ChatsService } from "./chats.service";

/** Staff with pages.messages and joined client members; everyone else gets 403. */
@Controller("messages")
export class ChatsController {
  constructor(private readonly chats: ChatsService) {}

  @Get("chats")
  list(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<ChatList> {
    return this.chats.list(agency.id, session.user);
  }

  @Get("contacts")
  contacts(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<{ items: ChatContact[] }> {
    return this.chats.contactList(agency.id, session.user);
  }

  @Post("chats")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(openChatSchema, notFound)) input: OpenChat,
  ): Promise<ChatSummary> {
    return this.chats.open(agency.id, session.user, input);
  }
}
