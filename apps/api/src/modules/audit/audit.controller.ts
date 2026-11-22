import { Controller, Get, Query } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { AuditPage } from "@cpsdesk/contracts";
import { z } from "zod";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { AuditService } from "./audit.service";

const pageQuery = z.object({
  before: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

/** The agency's change history, for whoever holds "Tracking". */
@Controller("audit-events")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequirePermission("events.view")
  list(
    @CurrentAgency() agency: AgencyRow,
    @Query(new ZodPipe(pageQuery)) query: z.infer<typeof pageQuery>,
  ): Promise<AuditPage> {
    return this.audit.page(agency.id, query.limit, query.before);
  }
}
