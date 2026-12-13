import { Controller, Delete, Get, Param, Post as HttpPost, Query, Req, Res } from "@nestjs/common";
import {
  CONTENT_IMAGE_MAX_BYTES,
  DOCUMENT_MAX_BYTES,
  contentFileQuerySchema,
  type ContentFileKind,
  type Post,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { contentDisposition } from "../../../core/storage/content-disposition";
import { readUpload } from "../../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ContentFilesService } from "./content-files.service";

/** Uploads are multipart/form-data with one file field, "file". */
@Controller("content")
export class ContentFilesController {
  constructor(private readonly files: ContentFilesService) {}

  /** Served only from here, after the same checks as the post. Pictures show inline; documents download. */
  @Get("files/:fileId")
  async download(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("fileId") fileId: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const { file, bytes } = await this.files.download(agency.id, session.user, fileId);
    void reply
      .header("content-type", file.contentType)
      .header("content-length", bytes.length)
      .header(
        "content-disposition",
        contentDisposition(
          file.purpose === "image" || file.purpose === "team_image" ? "inline" : "attachment",
          file.name,
        ),
      )
      .header("cache-control", "private, max-age=31536000, immutable")
      .header("etag", `"${file.sha256}"`)
      .header("content-security-policy", "default-src 'none'; sandbox");
    return bytes;
  }

  @HttpPost(":id/files")
  async add(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Query(new ZodPipe(contentFileQuerySchema)) query: { kind: ContentFileKind },
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    const limit = query.kind === "image" ? CONTENT_IMAGE_MAX_BYTES : DOCUMENT_MAX_BYTES;
    const upload = await readUpload(request, "file", limit);
    return this.files.add(agency.id, session.user, id, query.kind, upload, actor);
  }

  @Delete(":id/files/:fileId")
  remove(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("fileId") fileId: string,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.files.remove(agency.id, session.user, id, fileId, actor);
  }
}
