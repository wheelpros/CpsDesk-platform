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
import { sendImage } from "./send-image";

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

  @Get("people/:id/photo")
  async serve(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    return sendImage(reply, await this.photos.forViewer(agency.id, session.user, id));
  }
}
