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
  Query,
} from "@nestjs/common";
import {
  createFormSchema,
  deleteFormSchema,
  formsQuerySchema,
  formVersionSchema,
  updateFormSchema,
  type CreateForm,
  type DeleteForm,
  type FormClients,
  type FormDetail,
  type FormPage,
  type FormsQuery,
  type FormVersion,
  type UpdateForm,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { FormsService } from "./forms.service";

@Controller("forms")
@RequirePermission("pages.forms")
export class FormsController {
  constructor(private readonly forms: FormsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(formsQuerySchema)) query: FormsQuery,
  ): Promise<FormPage> {
    return this.forms.page(agency.id, session.user, query);
  }

  @Get("clients")
  clients(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<FormClients> {
    return this.forms.clients(agency.id, session.user);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createFormSchema)) input: CreateForm,
    @CurrentActor() actor: Actor,
  ): Promise<FormDetail> {
    return this.forms.create(agency, session.user, input, actor);
  }

  @Get(":id")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<FormDetail> {
    return this.forms.open(agency.id, session.user, id);
  }

  @Put(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateFormSchema)) input: UpdateForm,
    @CurrentActor() actor: Actor,
  ): Promise<FormDetail> {
    return this.forms.update(agency, session.user, id, input, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(deleteFormSchema)) { version }: DeleteForm,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.forms.delete(agency.id, session.user, id, version, actor);
  }

  @Post(":id/withdraw")
  @HttpCode(HttpStatus.NO_CONTENT)
  withdraw(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(formVersionSchema)) { version }: FormVersion,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.forms.withdraw(agency.id, session.user, id, version, actor);
  }
}
