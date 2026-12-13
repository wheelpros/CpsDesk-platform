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
} from "@nestjs/common";
import {
  createReportTemplateSchema,
  updateReportTemplateSchema,
  type CreatedReport,
  type CreateReportTemplate,
  type ReportTemplates,
  type UpdateReportTemplate,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ReportTemplatesService } from "./report-templates.service";

@Controller("activity-reports/templates")
export class ReportTemplatesController {
  constructor(private readonly templates: ReportTemplatesService) {}

  @Get()
  list(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<ReportTemplates> {
    return this.templates.list(agency.id, session.user);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createReportTemplateSchema)) input: CreateReportTemplate,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedReport> {
    return this.templates.create(agency.id, session.user, input, actor);
  }

  @Put(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateReportTemplateSchema)) input: UpdateReportTemplate,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.templates.update(agency.id, session.user, id, input, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.templates.delete(agency.id, session.user, id, actor);
  }
}
