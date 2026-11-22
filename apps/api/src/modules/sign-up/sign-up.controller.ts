import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import { signUpSchema, type SignUp } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import { Public } from "../../core/auth/auth.guard";
import { SIGN_IN_RATE_LIMIT } from "../../core/auth/sign-in-rate-limit";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { SignUpService } from "./sign-up.service";

@Controller("sign-up")
@Public()
export class SignUpController {
  constructor(private readonly signUps: SignUpService) {}

  /** 202: the request waits for staff approval. */
  @Post()
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.ACCEPTED)
  async request(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(signUpSchema)) input: SignUp,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.signUps.request(agency.id, input, actor);
  }
}
