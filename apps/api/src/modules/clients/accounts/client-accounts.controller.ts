import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import {
  changeOwnerSchema,
  mergeClientsSchema,
  type ChangeOwner,
  type MergeClients,
  type MergePreview,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientAccountsService } from "./client-accounts.service";

/** The people on a client's account, its owner, and merging a duplicate account into it. */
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

  @Get("merge-preview")
  @RequirePermission("clients.manage_accounts")
  mergePreview(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Query("from") from: string | undefined,
  ): Promise<MergePreview> {
    return this.accounts.mergePreview(agency.id, session.user, id, from ?? "");
  }

  /** Permanent: the other account is folded into this one and deleted. */
  @Post("merge")
  @RequirePermission("clients.manage_accounts")
  @HttpCode(HttpStatus.NO_CONTENT)
  merge(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(mergeClientsSchema)) input: MergeClients,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.accounts.merge(agency.id, session.user, id, input.from, actor);
  }
}
