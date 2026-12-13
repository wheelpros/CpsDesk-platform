import { Controller, Delete, Get, Param, Post, Req, Res } from "@nestjs/common";
import { DOCUMENT_MAX_BYTES, type ActivityReport } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { contentDisposition } from "../../../core/storage/content-disposition";
import { readUpload } from "../../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ReportFilesService } from "./report-files.service";

/** Uploads are multipart/form-data with one file field, "file". */
@Controller("activity-reports")
export class ReportFilesController {
  constructor(private readonly files: ReportFilesService) {}

  /** Served only from here, after the same checks as the report. Pictures show inline; documents download. */
  @Get("files/:fileId")
  async download(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("fileId") fileId: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const { file, bytes } = await this.files.download(agency.id, session.user, fileId);
    const disposition = file.contentType.startsWith("image/") ? "inline" : "attachment";
    void reply
      .header("content-type", file.contentType)
      .header("content-length", bytes.length)
      .header("content-disposition", contentDisposition(disposition, file.name))
      .header("cache-control", "private, max-age=31536000, immutable")
      .header("etag", `"${file.sha256}"`)
      .header("content-security-policy", "default-src 'none'; sandbox");
    return bytes;
  }

  @Post(":id/files")
  async add(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Req() request: ApiRequest,
  ): Promise<ActivityReport> {
    const upload = await readUpload(request, "file", DOCUMENT_MAX_BYTES);
    return this.files.add(agency.id, session.user, id, upload);
  }

  @Delete(":id/files/:fileId")
  remove(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("fileId") fileId: string,
  ): Promise<ActivityReport> {
    return this.files.remove(agency.id, session.user, id, fileId);
  }
}
