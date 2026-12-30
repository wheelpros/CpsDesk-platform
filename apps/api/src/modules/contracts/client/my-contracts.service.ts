import { Injectable } from "@nestjs/common";
import type {
  MyContract,
  MyContractPage,
  MyContractsQuery,
  RequestContractChanges,
  SignContract,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { contractChanged, notAllowed } from "../contract-errors";
import { ContractsViewerService, type ClientContractsViewer } from "../contracts-viewer";
import { ContractNotifier } from "../notify/contract-notifier";
import { ContractSigningRepository } from "../signing/contract-signing.repository";
import { MyContractsRepository } from "./my-contracts.repository";

/** The client's side: reading what was sent to them, signing it, or asking for changes. */
@Injectable()
export class MyContractsService {
  constructor(
    private readonly viewers: ContractsViewerService,
    private readonly contracts: MyContractsRepository,
    private readonly signing: ContractSigningRepository,
    private readonly notifier: ContractNotifier,
  ) {}

  async page(agencyId: string, user: UserRow, query: MyContractsQuery): Promise<MyContractPage> {
    const viewer = this.viewers.client(user);
    const { items, total } = await this.contracts.page(agencyId, viewer, query);
    return pageFrom(items, total, query.page);
  }

  async open(agencyId: string, user: UserRow, id: string): Promise<MyContract> {
    const contract = await this.read(agencyId, user, id);
    if (contract.status === "waiting") await this.contracts.markOpened(agencyId, id, user);
    return contract;
  }

  /** Without telling the team it was opened, as when an app looks it up. */
  async read(agencyId: string, user: UserRow, id: string): Promise<MyContract> {
    return this.visible(agencyId, this.viewers.client(user), id);
  }

  async sign(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    { version, fullName, jobTitle }: SignContract,
    actor: Actor,
  ): Promise<MyContract> {
    const viewer = await this.asSigner(agency.id, user, id);
    const signature = { side: "client", version, fullName, jobTitle, user, actor } as const;
    const complete = await this.signing.sign(agency.id, id, signature);
    await this.notifier.signed(agency, id, user, complete);
    return this.visible(agency.id, viewer, id);
  }

  async requestChanges(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: RequestContractChanges,
    actor: Actor,
  ): Promise<MyContract> {
    const viewer = await this.asSigner(agency.id, user, id);
    await this.signing.requestChanges(agency.id, id, input, { user, actor });
    await this.notifier.changesRequested(agency, id, user);
    return this.visible(agency.id, viewer, id);
  }

  /** Only the person asked to sign answers for their company. */
  private async asSigner(agencyId: string, user: UserRow, id: string) {
    const viewer = this.viewers.client(user);
    const contract = await this.visible(agencyId, viewer, id);
    if (contract.toSign) return viewer;
    throw contract.status === "waiting" && !contract.signedBy.includes("client")
      ? notAllowed()
      : contractChanged();
  }

  private async visible(
    agencyId: string,
    viewer: ClientContractsViewer,
    id: string,
  ): Promise<MyContract> {
    const contract = isUuid(id) ? await this.contracts.find(agencyId, viewer, id) : null;
    if (!contract) throw notFound();
    return contract;
  }
}
