import { Controller, Get, Query } from "@nestjs/common";
import { linkOptionsQuerySchema, type LinkOptionsQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MessageLinksService } from "./message-links.service";

/** The # picker: portal items the writer may link. */
@Controller("messages/link-options")
export class LinksController {
  constructor(private readonly links: MessageLinksService) {}

  @Get()
  async options(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Query(new ZodPipe(linkOptionsQuerySchema)) query: LinkOptionsQuery,
  ) {
    return { items: await this.links.options(agency.id, auth.user, query.q) };
  }
}
