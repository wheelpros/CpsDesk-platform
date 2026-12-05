import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Sse,
  type MessageEvent,
} from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import type { AgencyRow } from "@cpsdesk/db";
import type { Observable } from "rxjs";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/session.service";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { LiveStreamService } from "./live-stream.service";

/** The browser says it's typing at most every few seconds; this is the ceiling. */
const TYPING_RATE_LIMIT = { rateLimit: { max: 40, timeWindow: "1 minute" } };

@Controller("messages")
export class LiveController {
  constructor(private readonly live: LiveStreamService) {}

  /** One stream per open tab; events arrive as JSON in the data field. */
  @Sse("stream")
  stream(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<Observable<MessageEvent>> {
    return this.live.open(agency.id, session.user);
  }

  @Post("chats/:chatId/typing")
  @RouteConfig(TYPING_RATE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  typing(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("chatId") chatId: string,
  ): Promise<void> {
    return this.live.typing(agency.id, session.user, chatId);
  }
}
