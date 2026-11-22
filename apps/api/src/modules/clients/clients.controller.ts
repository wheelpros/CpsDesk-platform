import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import {
  createClientAccountSchema,
  type ClientAccount,
  type CreateClientAccount,
} from "@cpsdesk/contracts";
import { ZodBody } from "../../core/http/zod-body.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ClientsService } from "./clients.service";

// Sample module for the foundation slice. Authentication and the permission
// guard arrive with the auth step; until then this is open on the agency's host.
@Controller("clients")
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get()
  async list(@CurrentAgency() agency: AgencyRow): Promise<{ items: ClientAccount[] }> {
    return { items: await this.clients.list(agency.id) };
  }

  @Get(":id")
  get(@CurrentAgency() agency: AgencyRow, @Param("id") id: string): Promise<ClientAccount> {
    return this.clients.get(agency.id, id);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodBody(createClientAccountSchema)) input: CreateClientAccount,
  ): Promise<ClientAccount> {
    return this.clients.create(agency.id, input);
  }
}
