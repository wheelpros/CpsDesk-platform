import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  editMessageSchema,
  markChatSchema,
  messagesPageQuerySchema,
  sendMessageSchema,
  type ChatPage,
  type EditMessage,
  type MarkChat,
  type Message,
  type MessagesPageQuery,
  type SendMessage,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MessageWritesService } from "./message-writes.service";
import { ThreadService } from "./thread.service";

/** A busy chat sends a message every couple of seconds; this stops a runaway script. */
const SEND_RATE_LIMIT = { rateLimit: { max: 30, timeWindow: "1 minute" } };

@Controller("messages/chats/:chatId")
export class ThreadController {
  constructor(
    private readonly thread: ThreadService,
    private readonly writes: MessageWritesService,
  ) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("chatId") chatId: string,
    @Query(new ZodPipe(messagesPageQuerySchema)) query: MessagesPageQuery,
  ): Promise<ChatPage> {
    return this.thread.page(agency.id, session.user, chatId, query);
  }

  @Post("messages")
  @RouteConfig(SEND_RATE_LIMIT)
  send(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("chatId") chatId: string,
    @Body(new ZodPipe(sendMessageSchema)) input: SendMessage,
  ): Promise<Message> {
    return this.writes.send(agency.id, session.user, chatId, input);
  }

  @Patch("messages/:messageId")
  edit(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("chatId") chatId: string,
    @Param("messageId") messageId: string,
    @Body(new ZodPipe(editMessageSchema)) input: EditMessage,
  ): Promise<Message> {
    return this.writes.edit(agency.id, session.user, { chatId, messageId }, input);
  }

  @Delete("messages/:messageId")
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("chatId") chatId: string,
    @Param("messageId") messageId: string,
  ): Promise<Message> {
    return this.writes.delete(agency.id, session.user, { chatId, messageId });
  }

  @Post("marks")
  @HttpCode(HttpStatus.NO_CONTENT)
  mark(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("chatId") chatId: string,
    @Body(new ZodPipe(markChatSchema)) input: MarkChat,
  ): Promise<void> {
    return this.thread.mark(agency.id, session.user, chatId, input);
  }
}
