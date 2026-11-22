import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import {
  createClientAccountSchema,
  pageQuerySchema,
  type ClientAccount,
  type ClientPage,
  type ClientProfile,
  type CreateClientAccount,
  type PageQuery,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/session.service";
import { ZodPipe } from "../../core/http/zod.pipe";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ClientsService } from "./clients.service";

@Controller("clients")
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get()
  @RequirePermission("clients.details")
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ): Promise<ClientPage> {
    return this.clients.page(agency.id, session.user, query);
  }

  @Get(":id")
  @RequirePermission("clients.details")
  profile(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ClientProfile> {
    return this.clients.profile(agency.id, session.user, id);
  }

  @Post()
  @RequirePermission("clients.edit")
  create(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(createClientAccountSchema)) input: CreateClientAccount,
    @CurrentActor() actor: Actor,
  ): Promise<ClientAccount> {
    return this.clients.create(agency.id, input, actor);
  }
}
