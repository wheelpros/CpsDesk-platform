import { Injectable } from "@nestjs/common";
import type {
  ContractClients,
  ContractParties,
  ContractParty,
  ContractSigners,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { PermissionService } from "../../../core/permissions/permission.service";
import { ContractsService } from "../build/contracts.service";
import { ContractsViewerService } from "../contracts-viewer";
import { ContractOptionsRepository } from "./contract-options.repository";

/** What the contract form offers while someone fills it in. */
@Injectable()
export class ContractOptionsService {
  constructor(
    private readonly viewers: ContractsViewerService,
    private readonly contracts: ContractsService,
    private readonly options: ContractOptionsRepository,
    private readonly permissions: PermissionService,
  ) {}

  /** Also the list's client filter, so anyone who opens the page can search. */
  async clients(
    agencyId: string,
    user: UserRow,
    search: string | undefined,
  ): Promise<ContractClients> {
    const viewer = await this.viewers.staff(agencyId, user);
    return { items: await this.options.clients(agencyId, viewer, search) };
  }

  /** Both sides' details, to check rather than type again. */
  async parties(agencyId: string, user: UserRow, clientId: string): Promise<ContractParties> {
    const viewer = await this.viewers.creator(agencyId, user);
    const client = isUuid(clientId) ? await this.options.client(agencyId, viewer, clientId) : null;
    if (!client) throw notFound();
    const { account, email } = client;
    const last = await this.options.lastParties(agencyId, account.id);
    const company = await this.options.company(agencyId);
    return {
      client: { id: account.id, name: account.name },
      firstParty: last.first ?? partyOf(company.name, company.email, null),
      secondParty: last.second ?? partyOf(account.legalName ?? account.name, email, account.phone),
    };
  }

  async signers(agencyId: string, user: UserRow, contractId: string): Promise<ContractSigners> {
    const { contract } = await this.contracts.permitted(agencyId, user, contractId, "edit");
    const { staff, client } = await this.whoCanSign(agencyId, contract.client.id);
    return { staff: staff.map(toSigner), client: client.map(toSigner) };
  }

  /** Whoever can sign in and open the contract, on each side. */
  async whoCanSign(agencyId: string, clientId: string) {
    const staff = await this.options.activeStaff(agencyId);
    return {
      staff: await this.permissions.holders(agencyId, staff, "pages.files"),
      client: await this.options.clientPeople(agencyId, clientId),
    };
  }
}

const toSigner = ({ id, name, jobTitle }: UserRow) => ({ id, name, jobTitle });

const partyOf = (name: string, email: string | null, phone: string | null): ContractParty => ({
  name,
  legalStatus: "",
  registration: "",
  address: "",
  email: email ?? "",
  phone: phone ?? "",
});
