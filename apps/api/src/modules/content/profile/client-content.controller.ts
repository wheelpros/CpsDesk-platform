import { Controller, Get, Param, Query } from "@nestjs/common";
import { pageQuerySchema, type ClientContent, type PageQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientContentService } from "./client-content.service";

@Controller("clients/:id/content")
export class ClientContentController {
  constructor(private readonly content: ClientContentService) {}

  @Get()
  @RequirePermission("clients.details")
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ): Promise<ClientContent> {
    return this.content.page(agency.id, session.user, id, query.page);
  }
}
