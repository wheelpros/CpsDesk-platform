import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  setUpTwoStepSchema,
  verifyTwoStepSchema,
  type CurrentUser,
  type SetUpTwoStep,
  type TwoStepApp,
  type TwoStepSetUp,
  type TwoStepState,
  type VerifyTwoStep,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { CurrentActor } from "../../../audit/current-actor";
import type { ApiRequest } from "../../../http/api-request";
import { ZodPipe } from "../../../http/zod.pipe";
import { CurrentAgency } from "../../../tenancy/tenant.guard";
import { Public } from "../../auth.guard";
import { BrowserSessions } from "../../sessions/browser-sessions";
import { SIGN_IN_RATE_LIMIT } from "../../sign-in-rate-limit";
import { SignInThrottle } from "../../throttle/sign-in-throttle";
import { TwoStepSignInService, type Finished, type Waiting } from "./two-step-sign-in.service";

/**
 * The page between the password and the portal. Nobody is signed in yet: a
 * short-lived cookie says whose sign-in is waiting.
 */
@Controller("auth/two-step")
@Public()
export class TwoStepController {
  constructor(
    private readonly twoStep: TwoStepSignInService,
    private readonly browsers: BrowserSessions,
    private readonly throttle: SignInThrottle,
  ) {}

  @Get()
  async state(
    @CurrentAgency() agency: AgencyRow,
    @Req() request: ApiRequest,
  ): Promise<TwoStepState> {
    return this.twoStep.stateOf(await this.waiting(agency, request));
  }

  @Post("app")
  @HttpCode(HttpStatus.OK)
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  async app(@CurrentAgency() agency: AgencyRow, @Req() request: ApiRequest): Promise<TwoStepApp> {
    return this.twoStep.offerApp(await this.waiting(agency, request));
  }

  @Post("email")
  @HttpCode(HttpStatus.ACCEPTED)
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  async email(@CurrentAgency() agency: AgencyRow, @Req() request: ApiRequest): Promise<void> {
    await this.twoStep.emailCode(await this.waiting(agency, request));
  }

  @Post("setup")
  @HttpCode(HttpStatus.OK)
  async setUp(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(setUpTwoStepSchema)) input: SetUpTwoStep,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<TwoStepSetUp> {
    const waiting = await this.waiting(agency, request);
    const browser = this.browsers.browserOf(request);
    const done = await this.throttled(request, waiting, () =>
      this.twoStep.setUp(waiting, input, { browser, actor }),
    );
    this.letIn(reply, done);
    return { user: done.user, recoveryCodes: done.recoveryCodes };
  }

  @Post("verify")
  @HttpCode(HttpStatus.OK)
  async verify(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(verifyTwoStepSchema)) input: VerifyTwoStep,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<CurrentUser> {
    const waiting = await this.waiting(agency, request);
    const browser = this.browsers.browserOf(request);
    const done = await this.throttled(request, waiting, () =>
      this.twoStep.verify(waiting, input, { browser, actor }),
    );
    this.letIn(reply, done);
    return done.user;
  }

  private waiting(agency: AgencyRow, request: FastifyRequest): Promise<Waiting> {
    return this.twoStep.find(agency, this.browsers.pendingTokenOf(request));
  }

  private throttled<T>(request: FastifyRequest, { agency, user }: Waiting, work: () => Promise<T>) {
    const { deviceToken } = this.browsers.browserOf(request);
    return this.throttle.attempt(
      request,
      agency,
      { step: "code", email: user.email, deviceToken },
      work,
    );
  }

  private letIn(reply: FastifyReply, { session }: Finished) {
    if (session) this.browsers.open(reply, session);
    this.browsers.stopWaiting(reply);
  }
}
