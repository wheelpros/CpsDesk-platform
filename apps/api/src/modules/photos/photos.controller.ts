import { Controller, Delete, Get, Param, Put, Req, Res } from "@nestjs/common";
import { PHOTO_MAX_UPLOAD_BYTES, type MyPhoto } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../core/http/api-request";
import { readUpload } from "../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { PhotosService } from "./photos.service";

@Controller()
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  /** multipart/form-data with one file field, "photo". */
  @Put("me/photo")
  async upload(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<MyPhoto> {
    const { bytes } = await readUpload(request, "photo", PHOTO_MAX_UPLOAD_BYTES);
    return this.photos.upload(agency.id, session.user, bytes, actor);
  }

  @Delete("me/photo")
  remove(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @CurrentActor() actor: Actor,
  ): Promise<MyPhoto> {
    return this.photos.remove(agency.id, session.user, actor);
  }

  /** Cached for good: the URL changes with the photo (?v= is its hash). */
  @Get("people/:id/photo")
  async serve(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const photo = await this.photos.forViewer(agency.id, session.user, id);
    void reply
      .header("content-type", photo.contentType)
      .header("cache-control", "private, max-age=31536000, immutable")
      .header("etag", `"${photo.sha256}"`)
      .header("content-security-policy", "default-src 'none'; sandbox");
    return photo.content;
  }
}
