import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  createInquirySchema,
  inquiriesQuerySchema,
  inquiryStatusSchema,
  updateInquirySchema,
  type CreateInquiry,
  type InquiriesQuery,
  type InquiryDetail,
  type InquiryOwners,
  type InquiryPage,
  type InquiryStatusChange,
  type UpdateInquiry,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { InquiriesService } from "./inquiries.service";

@Controller("inquiries")
@RequirePermission("inquiries.read")
export class InquiriesController {
  constructor(private readonly inquiries: InquiriesService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(inquiriesQuerySchema)) query: InquiriesQuery,
  ): Promise<InquiryPage> {
    return this.inquiries.page(agency.id, session.user, query);
  }

  @Get("owners")
  owners(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<InquiryOwners> {
    return this.inquiries.owners(agency.id, session.user);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createInquirySchema)) input: CreateInquiry,
    @CurrentActor() actor: Actor,
  ): Promise<InquiryDetail> {
    return this.inquiries.create(agency, session.user, input, actor);
  }

  @Get(":id")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<InquiryDetail> {
    return this.inquiries.open(agency.id, session.user, id);
  }

  @Put(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateInquirySchema)) input: UpdateInquiry,
    @CurrentActor() actor: Actor,
  ): Promise<InquiryDetail> {
    return this.inquiries.update(agency, session.user, id, input, actor);
  }

  @Post(":id/status")
  @HttpCode(HttpStatus.OK)
  setStatus(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(inquiryStatusSchema)) { status }: InquiryStatusChange,
    @CurrentActor() actor: Actor,
  ): Promise<InquiryDetail> {
    return this.inquiries.setStatus(agency.id, session.user, id, status, actor);
  }

  @Post(":id/duplicate")
  duplicate(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<InquiryDetail> {
    return this.inquiries.duplicate(agency.id, session.user, id, actor);
  }

  @Post(":id/read")
  @HttpCode(HttpStatus.NO_CONTENT)
  markRead(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ) {
    return this.inquiries.markRead(agency.id, session.user, id);
  }
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.inquiries.delete(agency.id, session.user, id, actor);
  }
}
