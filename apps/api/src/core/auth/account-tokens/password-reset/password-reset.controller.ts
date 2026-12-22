import { Body, Controller, HttpCode, HttpStatus, Post, Req } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  checkAccountTokenSchema,
  completePasswordResetSchema,
  requestPasswordResetSchema,
  type CheckAccountToken,
  type CompletePasswordReset,
  type RequestPasswordReset,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../audit/current-actor";
import type { ApiRequest } from "../../../http/api-request";
import { ZodPipe } from "../../../http/zod.pipe";
import { CurrentAgency } from "../../../tenancy/tenant.guard";
import { Public } from "../../auth.guard";
import { BrowserSessions } from "../../sessions/browser-sessions";
import { SIGN_IN_RATE_LIMIT } from "../../sign-in-rate-limit";
import { PasswordResetService } from "./password-reset.service";

/** Forgot password: ask for a link, check it, set the new password. */
@Controller("auth/password-reset")
@Public()
export class PasswordResetController {
  constructor(
    private readonly resets: PasswordResetService,
    private readonly browsers: BrowserSessions,
  ) {}

  /** 202 whatever the address, so the form can't be used to find out who has an account. */
  @Post()
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.ACCEPTED)
  async request(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(requestPasswordResetSchema)) input: RequestPasswordReset,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.resets.request(agency, input, actor);
  }

  @Post("check")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  check(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(checkAccountTokenSchema)) input: CheckAccountToken,
  ): Promise<void> {
    return this.resets.check(agency.id, input.token);
  }

  @Post("complete")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  complete(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(completePasswordResetSchema)) input: CompletePasswordReset,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.resets.complete(agency, input, this.browsers.browserOf(request), actor);
  }
}
