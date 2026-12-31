import { Body, Controller, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import {
  contractVersionSchema,
  sendContractSchema,
  signContractSchema,
  type ContractDetail,
  type ContractVersion,
  type SendContract,
  type SignContract,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ContractSigningService } from "./contract-signing.service";

@Controller("contracts/:id")
@RequirePermission("pages.files")
export class ContractSigningController {
  constructor(private readonly signing: ContractSigningService) {}

  @Post("send")
  @HttpCode(HttpStatus.OK)
  send(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(sendContractSchema)) input: SendContract,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    return this.signing.send(agency, session.user, id, input, actor);
  }

  @Post("take-back")
  @HttpCode(HttpStatus.OK)
  takeBack(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(contractVersionSchema)) { version }: ContractVersion,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    return this.signing.takeBack(agency.id, session.user, id, version, actor);
  }

  @Post("sign")
  @HttpCode(HttpStatus.OK)
  sign(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(signContractSchema)) input: SignContract,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    return this.signing.sign(agency, session.user, id, input, actor);
  }
}
