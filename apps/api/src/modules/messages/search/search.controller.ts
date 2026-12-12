import { Controller, Get, Query } from "@nestjs/common";
import { messageSearchQuerySchema, type MessageSearchQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MessageSearchService } from "./message-search.service";

@Controller("messages/search")
export class SearchController {
  constructor(private readonly search: MessageSearchService) {}

  @Get()
  async find(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Query(new ZodPipe(messageSearchQuerySchema)) query: MessageSearchQuery,
  ) {
    return { items: await this.search.search(agency.id, auth.user, query.q) };
  }
}
