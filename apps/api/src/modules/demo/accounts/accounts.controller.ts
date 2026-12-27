import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import {
  switchDemoAccountSchema,
  type CurrentUser,
  type DemoAccount,
  type SwitchDemoAccount,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { BrowserSessions } from "../../../core/auth/sessions/browser-sessions";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DemoAccountsService } from "./accounts.service";

/** The demo site's account switcher. A 404 unless DEMO_MODE is on. */
@Controller("demo/accounts")
export class DemoAccountsController {
  constructor(
    private readonly demo: DemoAccountsService,
    private readonly browsers: BrowserSessions,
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
    const { user, session } = await this.demo.switchTo(
      agency,
      current,
      input.userId,
      this.browsers.browserOf(request),
      actor,
    );
    this.browsers.open(reply, session);
    return user;
  }
}
