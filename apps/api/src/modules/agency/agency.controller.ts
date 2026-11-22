import { Controller, Get } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { Agency } from "@cpsdesk/contracts";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";

/** The public face of the agency this host belongs to: what the shell brands itself with. */
@Controller("agency")
export class AgencyController {
  @Get()
  current(@CurrentAgency() agency: AgencyRow): Agency {
    return agency;
  }
}
