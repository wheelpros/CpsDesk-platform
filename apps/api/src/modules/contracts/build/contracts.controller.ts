import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  contractDraftSchema,
  contractsQuerySchema,
  correctContractSchema,
  deleteContractSchema,
  updateContractSchema,
  type ContractDetail,
  type ContractDraft,
  type ContractPage,
  type ContractsQuery,
  type CorrectContract,
  type DeleteContract,
  type UpdateContract,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ContractsService } from "./contracts.service";

/** Contracts as staff. Writing them needs contracts.create too, checked in the service. */
@Controller("contracts")
@RequirePermission("pages.files")
export class ContractsController {
  constructor(private readonly contracts: ContractsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(contractsQuerySchema)) query: ContractsQuery,
  ): Promise<ContractPage> {
    return this.contracts.page(agency.id, session.user, query);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(contractDraftSchema)) draft: ContractDraft,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    return this.contracts.create(agency.id, session.user, draft, actor);
  }

  @Get(":id")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ContractDetail> {
    return this.contracts.open(agency.id, session.user, id);
  }

  @Put(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateContractSchema)) input: UpdateContract,
  ): Promise<ContractDetail> {
    return this.contracts.update(agency.id, session.user, id, input);
  }

  @Put(":id/details")
  correct(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(correctContractSchema)) input: CorrectContract,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    return this.contracts.correct(agency.id, session.user, id, input, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(deleteContractSchema)) { version }: DeleteContract,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.contracts.delete(agency.id, session.user, id, version, actor);
  }

  @Post(":id/copy")
  copy(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    return this.contracts.copy(agency.id, session.user, id, actor);
  }

  @Post(":id/renew")
  renew(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    return this.contracts.renew(agency.id, session.user, id, actor);
  }
}
