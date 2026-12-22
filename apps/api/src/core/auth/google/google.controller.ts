import { Controller, Get, Inject, NotFoundException, Query, Req, Res } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { APP_CONFIG, googleConfig, type AppConfig } from "../../../config";
import { CurrentActor } from "../../audit/current-actor";
import type { ApiRequest } from "../../http/api-request";
import { CurrentAgency, NoTenant } from "../../tenancy/tenant.guard";
import { Public } from "../auth.guard";
import { BrowserSessions } from "../sessions/browser-sessions";
import { hostCookieName, sessionCookieOptions } from "../sessions/session-cookie";
import { GoogleSignInService } from "./google-sign-in.service";

const ATTEMPT_SECONDS = 10 * 60;

const SIGN_IN_RATE_LIMIT = {
  rateLimit: {
    max: (request: FastifyRequest) => request.server.signInAttemptLimit,
    timeWindow: "15 minutes",
  },
};

/** In-app paths only, so the round trip through Google can't end on another site. */
const safeRedirectPath = (path: unknown) =>
  typeof path === "string" && /^\/(?![/\\])/.test(path) ? path : "/";

@Controller("auth/google")
@Public()
export class GoogleController {
  constructor(
    private readonly google: GoogleSignInService,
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
    const returnOrigin = `${request.protocol}://${request.host}`;
    const { url, browserToken } = await this.google.start(
      agency,
      returnOrigin,
      safeRedirectPath(redirect),
    );
    reply.setCookie(this.browserCookie(), browserToken, {
      ...sessionCookieOptions(this.config),
      maxAge: ATTEMPT_SECONDS,
    });
    return reply.redirect(url.toString(), 302);
  }

  /** The one address registered with Google, shared by every agency. */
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
    const browserToken = request.cookies?.[this.browserCookie()];
    const signedIn =
      typeof code === "string"
        ? await this.google.finish(
            agency,
            code,
            browserToken,
            this.browsers.browserOf(request),
            actor,
          )
        : null;

    reply.clearCookie(this.browserCookie(), sessionCookieOptions(this.config));
    if (!signedIn) return reply.redirect("/sign-in?error=google", 302);

    this.browsers.open(reply, signedIn.session);
    return reply.redirect(safeRedirectPath(signedIn.redirectPath), 302);
  }

  private requireEnabled() {
    if (!googleConfig(this.config)) throw new NotFoundException("Not found");
  }

  /** Ties the round trip through Google to the browser that started it. */
  private browserCookie() {
    return hostCookieName(this.config, "cps_google");
  }
}
