import { Injectable } from "@nestjs/common";
import type {
  ContractDetail,
  ContractDraft,
  ContractPage,
  ContractsQuery,
  CorrectContract,
  UpdateContract,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { StorageService } from "../../../core/storage/storage.service";
import { contractChanged, notAllowed } from "../contract-errors";
import { ContractsViewerService, type StaffContractsViewer } from "../contracts-viewer";
import { ContractNotifier } from "../notify/contract-notifier";
import { columnsOf, ContractWritesRepository } from "./contract-writes.repository";
import { ContractsRepository } from "./contracts.repository";
import { draftFrom } from "./draft-from";
import { nextTerm } from "./next-term";

type ContractAction = keyof ContractDetail["can"];

/** The staff side of contracts: finding them, writing drafts, and starting one from another. */
@Injectable()
export class ContractsService {
  constructor(
    private readonly viewers: ContractsViewerService,
    private readonly contracts: ContractsRepository,
    private readonly writes: ContractWritesRepository,
    private readonly notifier: ContractNotifier,
    private readonly storage: StorageService,
  ) {}

  async page(agencyId: string, user: UserRow, query: ContractsQuery): Promise<ContractPage> {
    const viewer = await this.viewers.staff(agencyId, user);
    const { items, total, counts } = await this.contracts.page(agencyId, viewer, query);
    return { ...pageFrom(items, total, query.page), counts };
  }

  async open(agencyId: string, user: UserRow, id: string): Promise<ContractDetail> {
    return this.visible(agencyId, await this.viewers.staff(agencyId, user), id);
  }

  async create(
    agencyId: string,
    user: UserRow,
    draft: ContractDraft,
    actor: Actor,
  ): Promise<ContractDetail> {
    const viewer = await this.viewers.creator(agencyId, user);
    const id = await this.writes.create(
      agencyId,
      { ...columnsOf(draft), source: "written" },
      { viewer, user, actor },
    );
    if (!id) throw notFound();
    return this.visible(agencyId, viewer, id);
  }

  async update(
    agencyId: string,
    user: UserRow,
    id: string,
    input: UpdateContract,
  ): Promise<ContractDetail> {
    const { viewer } = await this.permitted(agencyId, user, id, "edit");
    if (!(await this.writes.update(agencyId, viewer, id, input))) throw notFound();
    return this.visible(agencyId, viewer, id);
  }

  /** Puts right what was typed about a contract signed on paper. */
  async correct(
    agencyId: string,
    user: UserRow,
    id: string,
    input: CorrectContract,
    actor: Actor,
  ): Promise<ContractDetail> {
    const { viewer } = await this.permitted(agencyId, user, id, "correct");
    await this.writes.correct(agencyId, id, input, { user, actor });
    return this.visible(agencyId, viewer, id);
  }

  /** A new draft with the same words, parties and dates. */
  async copy(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<ContractDetail> {
    const { contract } = await this.permitted(agencyId, user, id, "copy");
    return this.create(agencyId, user, draftFrom(contract), actor);
  }

  /** A new draft that starts the day after this one ends, for as long again. */
  async renew(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<ContractDetail> {
    const { contract } = await this.permitted(agencyId, user, id, "renew");
    const dates = nextTerm(contract.startsOn!, contract.endsOn!);
    return this.create(agencyId, user, { ...draftFrom(contract), ...dates }, actor);
  }

  async delete(
    agencyId: string,
    user: UserRow,
    id: string,
    version: number,
    actor: Actor,
  ): Promise<void> {
    await this.permitted(agencyId, user, id, "delete");
    const files = await this.writes.delete(agencyId, id, version, actor);
    await afterCommit(() => this.storage.removeQuietly(files));
    await this.notifier.deleted(agencyId, id);
  }

  /** The contract, if the viewer may do this to it as it stands. */
  async permitted(agencyId: string, user: UserRow, id: string, action: ContractAction) {
    const viewer = await this.viewers.staff(agencyId, user);
    const contract = await this.visible(agencyId, viewer, id);
    if (!contract.can[action]) throw refusal(viewer, contract, action);
    return { viewer, contract };
  }

  /** The contract, if the viewer may open it. Otherwise the same 404 as a missing one. */
  async visible(
    agencyId: string,
    viewer: StaffContractsViewer,
    id: string,
  ): Promise<ContractDetail> {
    const contract = isUuid(id) ? await this.contracts.find(agencyId, viewer, id) : null;
    if (!contract) throw notFound();
    return contract;
  }
}

/** Where the contract stands is a conflict to reload for; never having the right is a refusal. */
function refusal(viewer: StaffContractsViewer, contract: ContractDetail, action: ContractAction) {
  const hasRight = action === "sign" ? contract.staffSigner?.id === viewer.id : viewer.creates;
  return hasRight ? contractChanged() : notAllowed();
}
