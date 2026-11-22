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
} from "@cpsdesk/contracts";
import type { FastifyReply, FastifyRequest } from "fastify";
import { APP_CONFIG, type AppConfig } from "../../config";
import type { ApiRequest } from "../http/api-request";
import { ZodPipe } from "../http/zod.pipe";
import { CurrentAgency } from "../tenancy/tenant.guard";
import { CurrentSession, Public } from "./auth.guard";
import { AuthService } from "./auth.service";
import type { ActiveSession } from "./session.service";
import { sessionCookieName, sessionCookieOptions } from "./session-cookie";

/** SIGN_IN_ATTEMPTS_PER_15_MIN tries per address (10 by default), on top of the global limit. */
const SIGN_IN_RATE_LIMIT = {
  rateLimit: {
    max: (request: FastifyRequest) => request.server.signInAttemptLimit,
    timeWindow: "15 minutes",
  },
};

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post("sign-in")
  @Public()
  @HttpCode(HttpStatus.OK)
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  async signIn(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(signInSchema)) input: SignIn,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<CurrentUser> {
    const userAgent = request.headers["user-agent"]?.slice(0, 500) ?? null;
    const { user, token, expiresAt } = await this.auth.signIn(agency.id, input, userAgent, actor);
    reply.setCookie(
      sessionCookieName(this.config),
      token,
      sessionCookieOptions(this.config, expiresAt),
    );
    return user;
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
    reply.clearCookie(sessionCookieName(this.config), sessionCookieOptions(this.config));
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
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.auth.changePassword(agency.id, auth, input, actor);
  }
}
