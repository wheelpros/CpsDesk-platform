import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import {
  myContractsQuerySchema,
  requestContractChangesSchema,
  signContractSchema,
  type MyContract,
  type MyContractPage,
  type MyContractsQuery,
  type RequestContractChanges,
  type SignContract,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MyContractsService } from "./my-contracts.service";

/** A client's own contracts. Staff get a 403 from the service. */
@Controller("me/contracts")
export class MyContractsController {
  constructor(private readonly contracts: MyContractsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(myContractsQuerySchema)) query: MyContractsQuery,
  ): Promise<MyContractPage> {
    return this.contracts.page(agency.id, session.user, query);
  }

  @Get(":id")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<MyContract> {
    return this.contracts.open(agency.id, session.user, id);
  }

  @Post(":id/sign")
  @HttpCode(HttpStatus.OK)
  sign(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(signContractSchema)) input: SignContract,
    @CurrentActor() actor: Actor,
  ): Promise<MyContract> {
    return this.contracts.sign(agency, session.user, id, input, actor);
  }

  @Post(":id/changes")
  @HttpCode(HttpStatus.OK)
  requestChanges(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(requestContractChangesSchema)) input: RequestContractChanges,
    @CurrentActor() actor: Actor,
  ): Promise<MyContract> {
    return this.contracts.requestChanges(agency, session.user, id, input, actor);
  }
}
