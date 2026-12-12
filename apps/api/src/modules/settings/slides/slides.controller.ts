import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
} from "@nestjs/common";
import {
  reorderSlidesSchema,
  SLIDE_IMAGE_MAX_UPLOAD_BYTES,
  updateSlideSchema,
  type LoginSlide,
  type LoginSlideList,
  type ReorderSlides,
  type UpdateSlide,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { readUploadForm } from "../../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { SlidesService } from "./slides.service";

@Controller("settings/slides")
@RequirePermission("settings.manage")
export class SlidesController {
  constructor(private readonly slides: SlidesService) {}

  @Get()
  list(@CurrentAgency() agency: AgencyRow): Promise<LoginSlideList> {
    return this.slides.list(agency.id);
  }

  /** multipart/form-data: title and subtitle first, then the picture as "image". */
  @Post()
  async add(
    @CurrentAgency() agency: AgencyRow,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<LoginSlide> {
    const upload = await readUploadForm(request, "image", SLIDE_IMAGE_MAX_UPLOAD_BYTES);
    return this.slides.add(agency.id, upload, actor);
  }

  @Put("order")
  reorder(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(reorderSlidesSchema)) input: ReorderSlides,
    @CurrentActor() actor: Actor,
  ): Promise<LoginSlideList> {
    return this.slides.reorder(agency.id, input.ids, actor);
  }

  @Put(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(updateSlideSchema)) input: UpdateSlide,
    @CurrentActor() actor: Actor,
  ): Promise<LoginSlide> {
    return this.slides.update(agency.id, id, input, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.slides.remove(agency.id, id, actor);
  }
}
