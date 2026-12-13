import { Body, Controller, Delete, Get, Param, Put, Req } from "@nestjs/common";
import {
  LOGO_MAX_UPLOAD_BYTES,
  LOGO_VARIANTS,
  setBrandColorSchema,
  type Branding,
  type LogoVariant,
  type SetBrandColor,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import type { ApiRequest } from "../../../core/http/api-request";
import { notFound } from "../../../core/http/not-found";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { readUpload } from "../../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { BrandingService } from "./branding.service";

const variantOf = (value: string): LogoVariant => {
  if (!(LOGO_VARIANTS as readonly string[]).includes(value)) throw notFound();
  return value as LogoVariant;
};

@Controller("settings/branding")
@RequirePermission("settings.manage")
export class BrandingController {
  constructor(private readonly branding: BrandingService) {}

  @Get()
  read(@CurrentAgency() agency: AgencyRow): Promise<Branding> {
    return this.branding.read(agency);
  }

  /** multipart/form-data with one file field, "logo". */
  @Put("logo/:variant")
  async uploadLogo(
    @CurrentAgency() agency: AgencyRow,
    @Param("variant") variant: string,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<Branding> {
    const theme = variantOf(variant);
    const { bytes } = await readUpload(request, "logo", LOGO_MAX_UPLOAD_BYTES);
    return this.branding.uploadLogo(agency, theme, bytes, actor);
  }

  @Delete("logo/:variant")
  removeLogo(
    @CurrentAgency() agency: AgencyRow,
    @Param("variant") variant: string,
    @CurrentActor() actor: Actor,
  ): Promise<Branding> {
    return this.branding.removeLogo(agency, variantOf(variant), actor);
  }

  @Put("color")
  setColor(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(setBrandColorSchema)) input: SetBrandColor,
    @CurrentActor() actor: Actor,
  ): Promise<Branding> {
    return this.branding.setColor(agency, input.color, actor);
  }
}
