import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  confirmTwoStepSchema,
  type ConfirmTwoStep,
  type MyTwoStep,
  type RecoveryCodes,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { CurrentActor } from "../../../audit/current-actor";
import type { ApiRequest } from "../../../http/api-request";
import { ZodPipe } from "../../../http/zod.pipe";
import { CurrentAgency } from "../../../tenancy/tenant.guard";
import { CurrentSession } from "../../auth.guard";
import { BrowserSessions } from "../../sessions/browser-sessions";
import type { ActiveSession } from "../../sessions/session.service";
import type { UserRow } from "../../sessions/sessions.repository";
import { SIGN_IN_RATE_LIMIT } from "../../sign-in-rate-limit";
import { SignInThrottle } from "../../throttle/sign-in-throttle";
import { MyTwoStepService } from "./my-two-step.service";

/** Your own two-step sign-in, from your Profile page. */
@Controller("me/two-step")
export class MyTwoStepController {
  constructor(
    private readonly twoStep: MyTwoStepService,
    private readonly browsers: BrowserSessions,
    private readonly throttle: SignInThrottle,
  ) {}

  @Get()
  mine(@CurrentSession() { user }: ActiveSession): Promise<MyTwoStep> {
    return this.twoStep.mine(user);
  }

  @Post("email")
  @HttpCode(HttpStatus.ACCEPTED)
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  email(@CurrentAgency() agency: AgencyRow, @CurrentSession() { user }: ActiveSession) {
    return this.twoStep.emailCode(agency, user);
  }

  @Post("recovery-codes")
  @HttpCode(HttpStatus.OK)
  renewRecoveryCodes(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() { user }: ActiveSession,
    @Body(new ZodPipe(confirmTwoStepSchema)) { code }: ConfirmTwoStep,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<RecoveryCodes> {
    const { userAgent } = this.browsers.browserOf(request);
    return this.throttled(request, agency, user, () =>
      this.twoStep.renewRecoveryCodes(agency, { user, actor, userAgent }, code),
    );
  }

  /** Leads to the set-up page, as a new sign-in would. */
  @Post("replace")
  @HttpCode(HttpStatus.NO_CONTENT)
  async replace(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() { user }: ActiveSession,
    @Body(new ZodPipe(confirmTwoStepSchema)) { code }: ConfirmTwoStep,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    const { userAgent } = this.browsers.browserOf(request);
    const pending = await this.throttled(request, agency, user, () =>
      this.twoStep.startReplacing(agency, { user, actor, userAgent }, code),
    );
    this.browsers.wait(reply, pending);
  }

  private throttled<T>(
    request: FastifyRequest,
    agency: AgencyRow,
    { email }: UserRow,
    work: () => Promise<T>,
  ) {
    const { deviceToken } = this.browsers.browserOf(request);
    return this.throttle.attempt(request, agency, { step: "code", email, deviceToken }, work);
  }
}
