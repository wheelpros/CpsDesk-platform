import { Body, Controller, Delete, Get, Patch, Put, Req } from "@nestjs/common";
import {
  PHOTO_MAX_UPLOAD_BYTES,
  updateMyCompanySchema,
  type MyCompany,
  type UpdateMyCompany,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { readUpload } from "../../../core/storage/upload/read-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MyCompanyService } from "./my-company.service";

/** A client's own company, for its owner alone. */
@Controller("me/company")
export class MyCompanyController {
  constructor(private readonly companies: MyCompanyService) {}

  @Get()
  get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<MyCompany> {
    return this.companies.get(agency.id, session.user);
  }

  @Patch()
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(updateMyCompanySchema)) input: UpdateMyCompany,
    @CurrentActor() actor: Actor,
  ): Promise<MyCompany> {
    return this.companies.update(agency.id, session.user, input, actor);
  }

  /** multipart/form-data with one file field, "logo". */
  @Put("logo")
  async uploadLogo(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<MyCompany> {
    const { bytes } = await readUpload(request, "logo", PHOTO_MAX_UPLOAD_BYTES);
    return this.companies.uploadLogo(agency.id, session.user, bytes, actor);
  }

  @Delete("logo")
  removeLogo(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @CurrentActor() actor: Actor,
  ): Promise<MyCompany> {
    return this.companies.removeLogo(agency.id, session.user, actor);
  }
}
