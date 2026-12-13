import { Controller, Get } from "@nestjs/common";
import type { ShellCounts } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ShellService } from "./shell.service";

/** What the app shell needs besides the session: staff and clients alike. */
@Controller("shell")
export class ShellController {
  constructor(private readonly shell: ShellService) {}

  @Get("counts")
  counts(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
  ): Promise<ShellCounts> {
    return this.shell.counts(agency.id, auth.user);
  }
}
