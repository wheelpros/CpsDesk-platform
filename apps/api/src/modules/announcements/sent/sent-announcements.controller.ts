import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import {
  ANNOUNCEMENT_IMAGE_MAX_BYTES,
  confirmDeleteSchema,
  editAnnouncementSchema,
  pageQuerySchema,
  type EditAnnouncement,
  type ManagedAnnouncement,
  type ManagedAnnouncementDetail,
  type PageQuery,
  type SentAnnouncementsPage,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { readUpload } from "../../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { managerOf } from "../announcement-manager";
import { SentAnnouncementsService } from "./sent-announcements.service";

/** The announcements someone sent, to look back at, correct or take away. */
@Controller("announcements/sent")
@RequirePermission("announcements.send")
export class SentAnnouncementsController {
  constructor(private readonly sent: SentAnnouncementsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ): Promise<SentAnnouncementsPage> {
    return this.sent.page(agency.id, managerOf(session.user), query.page);
  }

  @Get(":id")
  detail(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ManagedAnnouncementDetail> {
    return this.sent.detail(agency.id, managerOf(session.user), id);
  }

  @Patch(":id")
  edit(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(editAnnouncementSchema)) input: EditAnnouncement,
    @CurrentActor() actor: Actor,
  ): Promise<ManagedAnnouncement> {
    return this.sent.edit(agency, managerOf(session.user), id, input, actor);
  }

  /** multipart/form-data with one file field, "image". */
  @Put(":id/image")
  async setImage(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<ManagedAnnouncement> {
    const { bytes } = await readUpload(request, "image", ANNOUNCEMENT_IMAGE_MAX_BYTES);
    return this.sent.setImage(agency.id, managerOf(session.user), id, bytes, actor);
  }

  @Delete(":id/image")
  removeImage(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<ManagedAnnouncement> {
    return this.sent.removeImage(agency.id, managerOf(session.user), id, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(confirmDeleteSchema)) _confirmed: unknown,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.sent.delete(agency.id, managerOf(session.user), id, actor);
  }
}
