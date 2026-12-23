import { Body, Controller, Get, Param, Post, Put, Query, Req, Res } from "@nestjs/common";
import {
  ANNOUNCEMENT_IMAGE_MAX_BYTES,
  announcementRecipientsQuerySchema,
  sendAnnouncementSchema,
  type Announcement,
  type AnnouncementRecipientOptions,
  type AnnouncementRecipientsQuery,
  type AnnouncementSent,
  type OpenedAnnouncement,
  type SendAnnouncement,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../core/http/api-request";
import { ZodPipe } from "../../core/http/zod.pipe";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { readUpload } from "../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { AnnouncementsService } from "./announcements.service";

@Controller("announcements")
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Get("recipients")
  @RequirePermission("announcements.send")
  recipients(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(announcementRecipientsQuerySchema)) query: AnnouncementRecipientsQuery,
  ): Promise<AnnouncementRecipientOptions> {
    return this.announcements.recipientOptions(agency.id, session.user, query.audience);
  }

  @Post()
  @RequirePermission("announcements.send")
  send(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(sendAnnouncementSchema)) input: SendAnnouncement,
    @CurrentActor() actor: Actor,
  ): Promise<AnnouncementSent> {
    return this.announcements.send(agency, session.user, input, actor);
  }

  @Get(":id")
  one(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<OpenedAnnouncement> {
    return this.announcements.one(agency.id, session.user, id);
  }

  /** multipart/form-data with one file field, "image". */
  @Put(":id/image")
  @RequirePermission("announcements.send")
  async attachImage(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Req() request: ApiRequest,
  ): Promise<Announcement> {
    const { bytes } = await readUpload(request, "image", ANNOUNCEMENT_IMAGE_MAX_BYTES);
    return this.announcements.attachImage(agency.id, session.user, id, bytes);
  }

  @Get(":id/image")
  async image(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const bytes = await this.announcements.image(agency.id, session.user, id);
    void reply
      .header("content-type", "image/webp")
      .header("cache-control", "private, max-age=86400")
      .header("content-security-policy", "default-src 'none'; sandbox");
    return bytes;
  }
}
