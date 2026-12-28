import { Body, Controller, HttpCode, Post, Req, Res } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  demoCodeSchema,
  demoPassSchema,
  type CurrentUser,
  type DemoCode,
  type DemoDoor,
  type DemoInvitation,
  type DemoPass,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { Public } from "../../../core/auth/auth.guard";
import { BrowserSessions } from "../../../core/auth/sessions/browser-sessions";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DEMO_ENTRY_RATE_LIMIT } from "./entry-rate-limit";
import { DemoEntryService } from "./entry.service";

/** Secrets come in the body, never the address, so they stay out of every log. */
@Controller("demo/entry")
@Public()
export class DemoEntryController {
  constructor(
    private readonly entry: DemoEntryService,
    private readonly browsers: BrowserSessions,
  ) {}

  /** No limit of its own: the page asks again and again while the copy is being made. */
  @Post("look")
  @HttpCode(200)
  look(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(demoCodeSchema)) { code }: DemoCode,
  ): Promise<DemoInvitation> {
    return this.entry.look(agency, code);
  }

  @Post("open")
  @HttpCode(200)
  @RouteConfig(DEMO_ENTRY_RATE_LIMIT)
  open(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(demoCodeSchema)) { code }: DemoCode,
  ): Promise<DemoDoor> {
    return this.entry.open(agency, code);
  }

  @Post("enter")
  @HttpCode(200)
  @RouteConfig(DEMO_ENTRY_RATE_LIMIT)
  async enter(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(demoPassSchema)) { pass }: DemoPass,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<CurrentUser> {
    const browser = this.browsers.browserOf(request);
    const { user, session } = await this.entry.enter(agency, pass, browser, actor);
    this.browsers.open(reply, session);
    return user;
  }
}
