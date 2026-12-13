import { Controller, Get, HttpStatus, Param, Res, StreamableFile } from "@nestjs/common";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { contentDisposition } from "../../../core/storage/content-disposition";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { FileContentService } from "./file-content.service";

/** Looking at and downloading a file, staff and clients alike. */
@Controller("library/files/:id")
export class FileContentController {
  constructor(private readonly content: FileContentService) {}

  /** Read by the page itself; the sandbox keeps it from running if opened directly. */
  @Get("preview")
  async preview(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    const preview = await this.content.preview(agency.id, session.user, id);
    void reply
      .header("content-type", preview.contentType)
      .header("content-disposition", contentDisposition("inline", preview.name))
      // Asked again every time: a file that stops being shared stops showing.
      .header("cache-control", "private, no-cache")
      .header("content-security-policy", "default-src 'none'; sandbox");
    return new StreamableFile(preview.body, { type: preview.contentType });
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
