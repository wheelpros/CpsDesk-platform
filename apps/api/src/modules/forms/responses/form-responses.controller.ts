import { Controller, Get, HttpStatus, Param, Res, StreamableFile } from "@nestjs/common";
import type { FormResponse } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { contentDisposition } from "../../../core/storage/content-disposition";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { FormResponsesService } from "./form-responses.service";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

@Controller("forms/:id")
@RequirePermission("pages.forms")
export class FormResponsesController {
  constructor(private readonly responses: FormResponsesService) {}

  @Get("response")
  read(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<FormResponse> {
    return this.responses.read(agency.id, session.user, id);
  }

  @Get("export")
  async export(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    const { fileName, body } = await this.responses.export(agency, session.user, id, actor);
    void reply
      .header("content-disposition", contentDisposition("attachment", fileName))
      .header("cache-control", "no-store");
    return new StreamableFile(body, { type: XLSX });
  }

  @Get("files/:fileId")
  async download(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("fileId") fileId: string,
    @CurrentActor() actor: Actor,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    const link = await this.responses.downloadLink(agency.id, session.user, id, fileId, actor);
    void reply.header("cache-control", "no-store").redirect(link, HttpStatus.FOUND);
  }
}
