import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { changeOwnerSchema, type ChangeOwner } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientAccountsService } from "./client-accounts.service";

/** Manage a client account's teammates and owner. */
@Controller("clients/:id")
export class ClientAccountsController {
  constructor(private readonly accounts: ClientAccountsService) {}

  @Delete("people/:personId")
  @RequirePermission("clients.edit")
  @HttpCode(HttpStatus.NO_CONTENT)
  removePerson(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("personId") personId: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.accounts.removePerson(agency.id, session.user, id, personId, actor);
  }

  @Post("owner")
  @RequirePermission("clients.manage_accounts")
  @HttpCode(HttpStatus.NO_CONTENT)
  changeOwner(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(changeOwnerSchema)) input: ChangeOwner,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.accounts.changeOwner(agency.id, session.user, id, input.personId, actor);
  }
}
