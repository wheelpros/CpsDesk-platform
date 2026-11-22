import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import {
  createClientAccountSchema,
  type ClientAccount,
  type CreateClientAccount,
} from "@cpsdesk/contracts";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ClientsService } from "./clients.service";

@Controller("clients")
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get()
  @RequirePermission("clients.details")
  async list(@CurrentAgency() agency: AgencyRow): Promise<{ items: ClientAccount[] }> {
    return { items: await this.clients.list(agency.id) };
  }

  @Get(":id")
  @RequirePermission("clients.details")
  get(@CurrentAgency() agency: AgencyRow, @Param("id") id: string): Promise<ClientAccount> {
    return this.clients.get(agency.id, id);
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
