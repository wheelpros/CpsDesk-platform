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

  /** The contract and its two signers, once it has everything it needs to go out. */
  async prepareSend(
    agencyId: string,
    user: UserRow,
    id: string,
    { staffSignerId, clientSignerId }: Pick<SendContract, "staffSignerId" | "clientSignerId">,
  ) {
    const { viewer, contract } = await this.contracts.permitted(agencyId, user, id, "edit");
    if (contractBlanks(contract.source, contract).length) throw contractIncomplete();
    const { staff, client } = await this.options.whoCanSign(agencyId, contract.client.id);
    const staffSigner = staff.find((person) => person.id === staffSignerId);
    const clientSigner = client.find((person) => person.id === clientSignerId);
    if (!staffSigner || !clientSigner) throw signerUnavailable();
    return { viewer, contract, staffSigner, clientSigner };
  }

  /** Out to the client, with the sender's signature on it when they are the one who signs. */
  async send(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    { jobTitle, ...input }: SendContract,
    actor: Actor,
  ): Promise<ContractDetail> {
    const { viewer } = await this.prepareSend(agency.id, user, id, input);
    const signs = input.staffSignerId === user.id;
    if (signs && !jobTitle) throw contractIncomplete();
    const signature = signs ? { signer: user, jobTitle } : null;
    await this.signing.send(agency.id, id, input, { user, actor }, signature);
    await this.notifier.sent(agency, id, signs ? user : undefined);
    return this.contracts.visible(agency.id, viewer, id);
  }

  /** As a connected app sends it. An app never signs, so a sender who signs is asked to as well. */
  async sendUnsigned(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: Omit<SendContract, "jobTitle">,
    actor: Actor,
  ): Promise<void> {
    await this.prepareSend(agency.id, user, id, input);
    await this.signing.send(agency.id, id, input, { user, actor }, null);
    await this.notifier.sent(agency, id);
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
