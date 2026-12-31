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
} from "@nestjs/common";
import {
  confirmDeleteSchema,
  saveContractTemplateSchema,
  updateContractTemplateSchema,
  type ConfirmDelete,
  type ContractTemplate,
  type ContractTemplates,
  type SaveContractTemplate,
  type UpdateContractTemplate,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ContractTemplatesService } from "./contract-templates.service";

@Controller("contracts/templates")
@RequirePermission("pages.files")
export class ContractTemplatesController {
  constructor(private readonly templates: ContractTemplatesService) {}

  @Get()
  all(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<ContractTemplates> {
    return this.templates.all(agency.id, session.user);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(saveContractTemplateSchema)) input: SaveContractTemplate,
    @CurrentActor() actor: Actor,
  ): Promise<ContractTemplate> {
    return this.templates.create(agency.id, session.user, input, actor);
  }

  @Put(":templateId")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("templateId") id: string,
    @Body(new ZodPipe(updateContractTemplateSchema)) input: UpdateContractTemplate,
    @CurrentActor() actor: Actor,
  ): Promise<ContractTemplate> {
    return this.templates.update(agency.id, session.user, id, input, actor);
  }

  @Delete(":templateId")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("templateId") id: string,
    @Body(new ZodPipe(confirmDeleteSchema)) _confirm: ConfirmDelete,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.templates.delete(agency.id, session.user, id, actor);
  }
}
