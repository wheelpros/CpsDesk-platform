import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  acceptInvitationSchema,
  checkAccountTokenSchema,
  sendInvitationSchema,
  type AcceptInvitation,
  type CheckAccountToken,
  type Invitation,
  type SendInvitation,
  type SignInReply,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../audit/current-actor";
import type { ApiRequest } from "../../../http/api-request";
import { ZodPipe } from "../../../http/zod.pipe";
import { RequirePermission } from "../../../permissions/permission.guard";
import { CurrentAgency } from "../../../tenancy/tenant.guard";
import { CurrentSession, Public } from "../../auth.guard";
import type { ActiveSession } from "../../sessions/session.service";
import { BrowserSessions } from "../../sessions/browser-sessions";
import { SIGN_IN_RATE_LIMIT } from "../../sign-in-rate-limit";
import { SignInGate } from "../../two-step/sign-in-gate";
import { InvitationService } from "./invitation.service";

@Controller("invitations")
export class InvitationController {
  constructor(
    private readonly invitations: InvitationService,
    private readonly gate: SignInGate,
    private readonly browsers: BrowserSessions,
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

  /** Accepting signs the person in: they just proved they hold the email. */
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
  ): Promise<SignInReply> {
    const user = await this.invitations.accept(agency.id, input, actor);
    const browser = this.browsers.browserOf(request);
    return this.browsers.admit(reply, await this.gate.admit(agency, user, browser, actor));
  }
}
