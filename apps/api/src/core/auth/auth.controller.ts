import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../audit/current-actor";
import {
  changePasswordSchema,
  signInSchema,
  type ChangePassword,
  type CurrentUser,
  type SignIn,
  type SignInReply,
} from "@cpsdesk/contracts";
import type { FastifyReply } from "fastify";
import type { ApiRequest } from "../http/api-request";
import { ZodPipe } from "../http/zod.pipe";
import { CurrentAgency } from "../tenancy/tenant.guard";
import { CurrentSession, Public } from "./auth.guard";
import { AuthService } from "./auth.service";
import { SIGN_IN_RATE_LIMIT } from "./sign-in-rate-limit";
import type { ActiveSession } from "./sessions/session.service";
import { BrowserSessions } from "./sessions/browser-sessions";
import { SignInGate } from "./two-step/sign-in-gate";
import { SignInThrottle } from "./throttle/sign-in-throttle";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly gate: SignInGate,
    private readonly browsers: BrowserSessions,
    private readonly throttle: SignInThrottle,
  ) {}

  @Post("sign-in")
  @Public()
  @HttpCode(HttpStatus.OK)
  async signIn(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(signInSchema)) input: SignIn,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<SignInReply> {
    const browser = this.browsers.browserOf(request);
    const who = {
      step: "password" as const,
      email: input.email,
      deviceToken: browser.deviceToken,
    };
    const user = await this.throttle.attempt(request, agency, who, () =>
      this.auth.verifyPassword(agency, input, actor),
    );
    return this.browsers.admit(reply, await this.gate.admit(agency, user, browser, actor));
  }

  @Post("sign-out")
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    if (request.agency && request.auth) {
      await this.auth.signOut(request.agency.id, request.auth.session.id, actor);
    }
    this.browsers.close(reply);
  }

  @Get("me")
  @Public()
  me(@Req() request: ApiRequest): Promise<CurrentUser> {
    if (!request.agency || !request.auth) throw new UnauthorizedException("Sign in to continue");
    return this.auth.toCurrentUser(request.agency.id, request.auth.user);
  }

  @Post("password")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  changePassword(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Body(new ZodPipe(changePasswordSchema)) input: ChangePassword,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.auth.changePassword(agency, auth, input, this.browsers.browserOf(request), actor);
  }
}
