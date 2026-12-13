import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
} from "@nestjs/common";
import {
  inviteClientSchema,
  leadNoteSchema,
  leadsQuerySchema,
  leadStatusSchema,
  type InviteClient,
  type LeadDetail,
  type LeadNote,
  type LeadPage,
  type LeadsQuery,
  type LeadStatusChange,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { contentDisposition } from "../../../core/storage/content-disposition";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { LeadsService } from "./leads.service";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

@Controller("inquiries")
@RequirePermission("inquiries.read")
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get("leads")
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(leadsQuerySchema)) query: LeadsQuery,
  ): Promise<LeadPage> {
    return this.leads.page(agency.id, session.user, query);
  }

  @Get("leads/:leadId")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("leadId") id: string,
  ): Promise<LeadDetail> {
    return this.leads.open(agency.id, session.user, id);
  }

  @Post("leads/:leadId/status")
  @HttpCode(HttpStatus.OK)
  setStatus(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("leadId") id: string,
    @Body(new ZodPipe(leadStatusSchema)) { status }: LeadStatusChange,
    @CurrentActor() actor: Actor,
  ): Promise<LeadDetail> {
    return this.leads.setStatus(agency.id, session.user, id, status, actor);
  }

  @Post("leads/:leadId/notes")
  addNote(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("leadId") id: string,
    @Body(new ZodPipe(leadNoteSchema)) { body }: LeadNote,
  ): Promise<LeadDetail> {
    return this.leads.addNote(agency.id, session.user, id, body);
  }

  @Post("leads/:leadId/client")
  makeClient(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("leadId") id: string,
    @Body(new ZodPipe(inviteClientSchema)) input: InviteClient,
    @CurrentActor() actor: Actor,
  ): Promise<LeadDetail> {
    return this.leads.makeClient(agency, session.user, id, input, actor);
  }

  @Delete("leads/:leadId")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("leadId") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.leads.delete(agency.id, session.user, id, actor);
  }

  @Get(":id/leads/export")
  async export(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    const { fileName, body } = await this.leads.export(agency, session.user, id, actor);
    void reply
      .header("content-disposition", contentDisposition("attachment", fileName))
      .header("cache-control", "no-store");
    return new StreamableFile(body, { type: XLSX });
  }
}
