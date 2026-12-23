import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import {
  pageQuerySchema,
  type ApprovedSignUp,
  type PageQuery,
  type SignUpRequestDetail,
  type SignUpRequestPage,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { SignUpQueueService } from "./sign-up-queue.service";

@Controller("clients/sign-ups")
export class SignUpQueueController {
  constructor(private readonly queue: SignUpQueueService) {}

  @Get()
  @RequirePermission("clients.details")
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ): Promise<SignUpRequestPage> {
    return this.queue.page(agency.id, session.user, query);
  }

  @Get(":id")
  @RequirePermission("clients.details")
  detail(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<SignUpRequestDetail> {
    return this.queue.detail(agency.id, session.user, id);
  }

  @Post(":id/approve")
  @RequirePermission("clients.approve")
  @HttpCode(HttpStatus.OK)
  approve(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<ApprovedSignUp> {
    return this.queue.approve(agency, session.user, id, actor);
  }

  @Post(":id/reject")
  @RequirePermission("clients.approve")
  @HttpCode(HttpStatus.NO_CONTENT)
  reject(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.queue.reject(agency.id, id, actor);
  }
}
