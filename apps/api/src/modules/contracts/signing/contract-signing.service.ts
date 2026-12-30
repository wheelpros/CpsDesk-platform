import { Injectable } from "@nestjs/common";
import {
  contractBlanks,
  type ContractDetail,
  type SendContract,
  type SignContract,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { ContractsService } from "../build/contracts.service";
import { contractIncomplete, signerUnavailable } from "../contract-errors";
import { ContractNotifier } from "../notify/contract-notifier";
import { ContractOptionsService } from "../options/contract-options.service";
import { ContractSigningRepository } from "./contract-signing.repository";

/** The agency's side of signing: sending a contract out, taking it back and signing it. */
@Injectable()
export class ContractSigningService {
  constructor(
    private readonly contracts: ContractsService,
    private readonly options: ContractOptionsService,
    private readonly signing: ContractSigningRepository,
    private readonly notifier: ContractNotifier,
  ) {}

  async send(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: SendContract,
    actor: Actor,
  ): Promise<ContractDetail> {
    const { viewer, contract } = await this.contracts.permitted(agency.id, user, id, "edit");
    if (contractBlanks(contract.source, contract).length) throw contractIncomplete();
    const { staff, client } = await this.options.whoCanSign(agency.id, contract.client.id);
    const can = (people: readonly UserRow[], wanted: string) =>
      people.some((person) => person.id === wanted);
    if (!can(staff, input.staffSignerId) || !can(client, input.clientSignerId)) {
      throw signerUnavailable();
    }
    await this.signing.send(agency.id, id, input, { user, actor });
    await this.notifier.sent(agency, id, user);
    return this.contracts.visible(agency.id, viewer, id);
  }

  async takeBack(
    agencyId: string,
    user: UserRow,
    id: string,
    version: number,
    actor: Actor,
  ): Promise<ContractDetail> {
    const { viewer } = await this.contracts.permitted(agencyId, user, id, "takeBack");
    await this.signing.takeBack(agencyId, id, version, { user, actor });
    return this.contracts.visible(agencyId, viewer, id);
  }

  async sign(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    { version, fullName, jobTitle }: SignContract,
    actor: Actor,
  ): Promise<ContractDetail> {
    const { viewer } = await this.contracts.permitted(agency.id, user, id, "sign");
    const signature = { side: "agency", version, fullName, jobTitle, user, actor } as const;
    const complete = await this.signing.sign(agency.id, id, signature);
    await this.notifier.signed(agency, id, user, complete);
    return this.contracts.visible(agency.id, viewer, id);
  }
}
