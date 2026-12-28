import { Controller, Get } from "@nestjs/common";
import type { DemoAllowance } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DemoCountsService } from "./demo-counts.service";

/** What a visitor can still add and delete in their copy. A 404 anywhere else. */
@Controller("demo/allowance")
export class DemoAllowanceController {
  constructor(private readonly counts: DemoCountsService) {}

  @Get()
  left(@CurrentAgency() agency: AgencyRow): Promise<DemoAllowance> {
    return this.counts.left(agency);
  }
}
