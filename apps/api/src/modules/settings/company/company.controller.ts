import { Body, Controller, Get, Put } from "@nestjs/common";
import {
  updateCompanyDetailsSchema,
  type CompanyDetails,
  type UpdateCompanyDetails,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { CompanyService } from "./company.service";

/** Settings > General. */
@Controller("settings/company")
@RequirePermission("settings.manage")
export class CompanyController {
  constructor(private readonly company: CompanyService) {}

  @Get()
  read(@CurrentAgency() agency: AgencyRow): Promise<CompanyDetails> {
    return this.company.read(agency.id);
  }

  @Put()
  update(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(updateCompanyDetailsSchema)) input: UpdateCompanyDetails,
    @CurrentActor() actor: Actor,
  ): Promise<CompanyDetails> {
    return this.company.update(agency.id, input, actor);
  }
}
