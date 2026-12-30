import { Controller, Get, HttpStatus, Param, Res, StreamableFile } from "@nestjs/common";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { contentDisposition } from "../../../core/storage/content-disposition";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ContractContentService } from "./contract-content.service";
import { PDF_TYPE } from "./contract-pdf";

/** Reading and downloading an uploaded contract, staff and clients alike. */
@Controller("contracts/:id/file")
export class ContractContentController {
  constructor(private readonly content: ContractContentService) {}

  /** Drawn by the page itself; the sandbox keeps it from running if opened directly. */
  @Get("preview")
  async preview(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    const { name, body } = await this.content.preview(agency.id, session.user, id);
    void reply
      .header("content-type", PDF_TYPE)
      .header("content-disposition", contentDisposition("inline", name))
      // Asked again every time: a contract that is taken back stops showing.
      .header("cache-control", "private, no-cache")
      .header("content-security-policy", "default-src 'none'; sandbox");
    return new StreamableFile(body, { type: PDF_TYPE });
  }

  @Get("download")
  async download(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    const link = await this.content.downloadLink(agency.id, session.user, id, actor);
    void reply.header("cache-control", "no-store").redirect(link, HttpStatus.FOUND);
  }
}
