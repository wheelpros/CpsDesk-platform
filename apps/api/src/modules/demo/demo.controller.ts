import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import {
  switchDemoAccountSchema,
  type CurrentUser,
  type DemoAccount,
  type SwitchDemoAccount,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { APP_CONFIG, type AppConfig } from "../../config";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import { sessionCookieName, sessionCookieOptions } from "../../core/auth/sessions/session-cookie";
import type { ApiRequest } from "../../core/http/api-request";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { DemoService } from "./demo.service";

/** The demo site's account switcher. A 404 unless DEMO_MODE is on. */
@Controller("demo/accounts")
export class DemoController {
  constructor(
    private readonly demo: DemoService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get()
  list(@CurrentAgency() agency: AgencyRow): Promise<DemoAccount[]> {
    return this.demo.list(agency.id);
  }

  @Post("switch")
  @HttpCode(HttpStatus.OK)
  async switchTo(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() current: ActiveSession,
    @Body(new ZodPipe(switchDemoAccountSchema)) input: SwitchDemoAccount,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<CurrentUser> {
    const userAgent = request.headers["user-agent"]?.slice(0, 500) ?? null;
    const { user, token, expiresAt } = await this.demo.switchTo(
      agency.id,
      current,
      input.userId,
      userAgent,
      actor,
    );
    reply.setCookie(
      sessionCookieName(this.config),
      token,
      sessionCookieOptions(this.config, expiresAt),
    );
    return user;
  }
}
