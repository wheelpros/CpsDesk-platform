import { Controller, Get, Query } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import {
  auditQuerySchema,
  type AuditFilters,
  type AuditPage,
  type AuditQuery,
} from "@cpsdesk/contracts";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { AuditService } from "./audit.service";

/** The agency's change history, for whoever holds "Tracking". */
@Controller("audit-events")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequirePermission("events.view")
  list(
    @CurrentAgency() agency: AgencyRow,
    @Query(new ZodPipe(auditQuerySchema)) query: AuditQuery,
  ): Promise<AuditPage> {
    return this.audit.page(agency, query);
  }

  @Get("filters")
  @RequirePermission("events.view")
  filters(@CurrentAgency() agency: AgencyRow): Promise<AuditFilters> {
    return this.audit.options(agency);
  }
}
