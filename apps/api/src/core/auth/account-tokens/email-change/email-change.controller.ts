import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  checkAccountTokenSchema,
  type CheckAccountToken,
  type EmailChange,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../audit/current-actor";
import { ZodPipe } from "../../../http/zod.pipe";
import { CurrentAgency } from "../../../tenancy/tenant.guard";
import { Public } from "../../auth.guard";
import { SIGN_IN_RATE_LIMIT } from "../../sign-in-rate-limit";
import { EmailChangeService } from "./email-change.service";

/** The link in an email-change message: whose it is, and confirming it. */
@Controller("auth/email-change")
@Public()
export class EmailChangeController {
  constructor(private readonly changes: EmailChangeService) {}

  @Post("check")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  check(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(checkAccountTokenSchema)) input: CheckAccountToken,
  ): Promise<EmailChange> {
    return this.changes.details(agency.id, input.token);
  }

  /** Its own step, so a mail scanner opening the link changes nothing. */
  @Post("confirm")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  confirm(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(checkAccountTokenSchema)) input: CheckAccountToken,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.changes.confirm(agency, input.token, actor);
  }
}
