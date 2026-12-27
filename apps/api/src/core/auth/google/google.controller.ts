import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  checkAccountTokenSchema,
  safeRedirect,
  type CheckAccountToken,
  type GoogleStart,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { APP_CONFIG, offersGoogle, takesSignUps, type AppConfig } from "../../../config";
import { CurrentActor } from "../../audit/current-actor";
import type { ApiRequest } from "../../http/api-request";
import { ZodPipe } from "../../http/zod.pipe";
import { CurrentAgency, NoTenant } from "../../tenancy/tenant.guard";
import { Public } from "../auth.guard";
import { BrowserSessions } from "../sessions/browser-sessions";
import { sessionCookieOptions } from "../sessions/session-cookie";
import { SIGN_IN_RATE_LIMIT } from "../sign-in-rate-limit";
import { InvitationService } from "../account-tokens/invitation/invitation.service";
import { googleCookieName, newcomerCookieName } from "./google-cookies";
import { NEWCOMER_SECONDS } from "./google-newcomers.repository";
import { GoogleSignInService } from "./google-sign-in.service";

const ATTEMPT_SECONDS = 10 * 60;

@Controller("auth/google")
@Public()
export class GoogleController {
  constructor(
    private readonly google: GoogleSignInService,
    private readonly invitations: InvitationService,
    private readonly browsers: BrowserSessions,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get("start")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  async start(
    @CurrentAgency() agency: AgencyRow,
    @Query("redirect") redirect: unknown,
    @Req() request: ApiRequest,
    @Res() reply: FastifyReply,
  ) {
    this.requireEnabled();
    const { url, browserToken } = await this.google.start(agency, originOf(request), {
      redirectPath: safeRedirect(redirect),
    });
    this.remember(reply, googleCookieName(this.config), browserToken, ATTEMPT_SECONDS);
    return reply.redirect(url.toString(), 302);
  }

  /**
   * From an invitation page: only the invited person's Google account can finish.
   * The link's secret comes in the body, so no address or log holds it.
   */
  @Post("start-invited")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  async startInvited(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(checkAccountTokenSchema)) input: CheckAccountToken,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<GoogleStart> {
    this.requireEnabled();
    const invitedUserId = await this.invitations.invitedUserId(agency.id, input.token);
    const { url, browserToken } = await this.google.start(agency, originOf(request), {
      invitedUserId,
    });
    this.remember(reply, googleCookieName(this.config), browserToken, ATTEMPT_SECONDS);
    return { url: url.toString() };
  }

  /** Where Google, or the shared sign-in service, sends people back: one address per server. */
  @Get("callback")
  @NoTenant()
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  async callback(
    @Query("state") state: unknown,
    @Query("code") code: unknown,
    @Res() reply: FastifyReply,
  ) {
    this.requireEnabled();
    const step = await this.google.callback(
      typeof state === "string" ? state : "",
      typeof code === "string" ? code : undefined,
    );
    if (!step.location) throw new NotFoundException("This sign-in link has expired");
    return reply.redirect(step.location, 302);
  }

  @Get("finish")
  async finish(
    @CurrentAgency() agency: AgencyRow,
    @Query("code") code: unknown,
    @Req() request: ApiRequest,
    @Res() reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ) {
    this.requireEnabled();
    const cookie = googleCookieName(this.config);
    const browserToken = request.cookies?.[cookie];
    const arrival =
      typeof code === "string"
        ? await this.google.finish(
            agency,
            code,
            browserToken,
            this.browsers.browserOf(request),
            actor,
          )
        : null;

    reply.clearCookie(cookie, sessionCookieOptions(this.config));
    const isRefused = arrival?.kind === "newcomer" && !takesSignUps(this.config);
    if (!arrival || isRefused) return reply.redirect("/sign-in?error=google", 302);
    if (arrival.kind === "newcomer") {
      this.remember(reply, newcomerCookieName(this.config), arrival.token, NEWCOMER_SECONDS);
      return reply.redirect("/sign-up/google", 302);
    }

    const target = safeRedirect(arrival.redirectPath);
    const { kind } = arrival.admission;
    this.browsers.admit(reply, arrival.admission);
    return reply.redirect(kind === "signed_in" ? target : twoStepUrl(target), 302);
  }

  private requireEnabled() {
    if (!offersGoogle(this.config)) throw new NotFoundException("Not found");
  }

  private remember(reply: FastifyReply, cookie: string, secret: string, maxAge: number) {
    reply.setCookie(cookie, secret, { ...sessionCookieOptions(this.config), maxAge });
  }
}

const originOf = (request: ApiRequest) => `${request.protocol}://${request.host}`;

const twoStepUrl = (target: string) =>
  target === "/" ? "/two-step" : `/two-step?redirect=${encodeURIComponent(target)}`;
