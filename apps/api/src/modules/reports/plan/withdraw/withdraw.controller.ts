import { Controller, Delete, HttpCode, HttpStatus, Param } from "@nestjs/common";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../../core/audit/current-actor";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/sessions/session.service";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { WithdrawService } from "./withdraw.service";

@Controller("activity-reports")
export class WithdrawController {
  constructor(private readonly withdrawals: WithdrawService) {}

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async withdraw(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.withdrawals.withdraw(agency.id, session.user, id, actor);
  }
}
