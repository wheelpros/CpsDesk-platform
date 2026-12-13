import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  clientFormsQuerySchema,
  type ClientFormPage,
  type ClientFormsQuery,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientFormsService } from "./client-forms.service";

@Controller("clients/:id/forms")
export class ClientFormsController {
  constructor(private readonly forms: ClientFormsService) {}

  @Get()
  @RequirePermission("clients.details")
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Query(new ZodPipe(clientFormsQuerySchema)) query: ClientFormsQuery,
  ): Promise<ClientFormPage> {
    return this.forms.page(agency.id, session.user, id, query);
  }
}
