import { Controller, Get } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { Agency } from "@cpsdesk/contracts";
import { Public } from "../../core/auth/auth.guard";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";

/** The public face of the agency this host belongs to: what the shell brands itself with. */
@Controller("agency")
@Public()
export class AgencyController {
  @Get()
  current(@CurrentAgency() agency: AgencyRow): Agency {
    return agency;
  }
}
