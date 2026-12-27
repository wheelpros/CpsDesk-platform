import {
  Body,
  Controller,
  Get,
  GoneException,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import { googleSignUpSchema, type GoogleNewcomer, type GoogleSignUp } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { APP_CONFIG, type AppConfig } from "../../config";
import { CurrentActor } from "../../core/audit/current-actor";
import { Public } from "../../core/auth/auth.guard";
import { newcomerCookieName } from "../../core/auth/google/google-cookies";
import {
  GoogleNewcomersRepository,
  type Newcomer,
} from "../../core/auth/google/google-newcomers.repository";
import { sessionCookieOptions } from "../../core/auth/sessions/session-cookie";
import { SIGN_IN_RATE_LIMIT } from "../../core/auth/sign-in-rate-limit";
import type { ApiRequest } from "../../core/http/api-request";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { SignUpService } from "./sign-up.service";

/** Asking for a client account after Google confirmed the email. The cookie says whose it is. */
@Controller("sign-up/google")
@Public()
export class GoogleSignUpController {
  constructor(
    private readonly signUps: SignUpService,
    private readonly newcomers: GoogleNewcomersRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get()
  async newcomer(
    @CurrentAgency() agency: AgencyRow,
    @Req() request: ApiRequest,
  ): Promise<GoogleNewcomer> {
    const { email, name } = await this.newcomerIn(agency.id, request);
    return { email, name, isWaiting: await this.signUps.isWaiting(agency.id, email) };
  }

  /** 202: the request waits for staff approval, like one from the Register form. */
  @Post()
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.ACCEPTED)
  async request(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(googleSignUpSchema)) input: GoogleSignUp,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    const { id, email } = await this.newcomerIn(agency.id, request);
    await this.signUps.request(agency.id, { ...input, email }, actor);
    await this.newcomers.forget(agency.id, id);
    reply.clearCookie(newcomerCookieName(this.config), sessionCookieOptions(this.config));
  }

  private async newcomerIn(agencyId: string, request: ApiRequest): Promise<Newcomer> {
    const token = request.cookies?.[newcomerCookieName(this.config)];
    const newcomer = token ? await this.newcomers.find(agencyId, token) : null;
    if (!newcomer) throw new GoneException("Continue with Google again to ask for an account");
    return newcomer;
  }
}
