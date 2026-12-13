import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  acceptInvitationSchema,
  checkAccountTokenSchema,
  sendInvitationSchema,
  type AcceptInvitation,
  type CheckAccountToken,
  type CurrentUser,
  type Invitation,
  type SendInvitation,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { APP_CONFIG, type AppConfig } from "../../../../config";
import { CurrentActor } from "../../../audit/current-actor";
import type { ApiRequest } from "../../../http/api-request";
import { ZodPipe } from "../../../http/zod.pipe";
import { RequirePermission } from "../../../permissions/permission.guard";
import { CurrentAgency } from "../../../tenancy/tenant.guard";
import { CurrentSession, Public } from "../../auth.guard";
import { AuthService } from "../../auth.service";
import type { ActiveSession } from "../../sessions/session.service";
import { sessionCookieName, sessionCookieOptions } from "../../sessions/session-cookie";
import { SIGN_IN_RATE_LIMIT } from "../../sign-in-rate-limit";
import { InvitationService } from "./invitation.service";

@Controller("invitations")
export class InvitationController {
  constructor(
    private readonly invitations: InvitationService,
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Staff only for now; inviting clients joins it with the people screens. */
  @Post()
  @RequirePermission("staff.manage")
  @HttpCode(HttpStatus.ACCEPTED)
  async send(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(sendInvitationSchema)) input: SendInvitation,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.invitations.send(agency, input, session.user, actor);
  }

  @Post("check")
  @Public()
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  check(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(checkAccountTokenSchema)) input: CheckAccountToken,
  ): Promise<Invitation> {
    return this.invitations.details(agency.id, input.token);
  }

  /** Accepting signs the person straight in: they just proved they hold the email. */
  @Post("accept")
  @Public()
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  async accept(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(acceptInvitationSchema)) input: AcceptInvitation,
    @Req() request: ApiRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
    @CurrentActor() actor: Actor,
  ): Promise<CurrentUser> {
    const user = await this.invitations.accept(agency.id, input, actor);
    const userAgent = request.headers["user-agent"]?.slice(0, 500) ?? null;
    const session = await this.auth.startSession(agency.id, user, userAgent, actor);
    reply.setCookie(
      sessionCookieName(this.config),
      session.token,
      sessionCookieOptions(this.config, session.expiresAt),
    );
    return session.user;
  }
}
