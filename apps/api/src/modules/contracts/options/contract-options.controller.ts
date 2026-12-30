import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  contractClientsQuerySchema,
  type ContractClients,
  type ContractClientsQuery,
  type ContractParties,
  type ContractSigners,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ContractOptionsService } from "./contract-options.service";

@Controller("contracts")
@RequirePermission("pages.files")
export class ContractOptionsController {
  constructor(private readonly options: ContractOptionsService) {}

  @Get("clients")
  clients(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(contractClientsQuerySchema)) { q }: ContractClientsQuery,
  ): Promise<ContractClients> {
    return this.options.clients(agency.id, session.user, q);
  }

  @Get("clients/:clientId/parties")
  parties(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("clientId") clientId: string,
  ): Promise<ContractParties> {
    return this.options.parties(agency.id, session.user, clientId);
  }

  @Get(":id/signers")
  signers(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ContractSigners> {
    return this.options.signers(agency.id, session.user, id);
  }
}
