import { Controller, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { TypingService } from "./typing.service";

/** The browser says it's typing at most every few seconds; this is the ceiling. */
const TYPING_RATE_LIMIT = { rateLimit: { max: 40, timeWindow: "1 minute" } };

/** Chat events reach the browser on the shared stream (modules/live); typing comes in here. */
@Controller("messages")
export class LiveController {
  constructor(private readonly typingService: TypingService) {}

  @Post("chats/:chatId/typing")
  @RouteConfig(TYPING_RATE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  typing(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("chatId") chatId: string,
  ): Promise<void> {
    return this.typingService.typing(agency.id, session.user, chatId);
  }
}
