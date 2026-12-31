import { Injectable } from "@nestjs/common";
import {
  contractBlanks,
  contractInput,
  contractOutput,
  contractSignersInput,
  contractSignersOutput,
  contractsInput,
  contractsOutput,
  contractTextInput,
  contractTextOutput,
  PAGE_SIZE,
  type ContractDetail,
} from "@cpsdesk/contracts";
import { isUuid } from "../../../core/http/not-found";
import { pageFrom, pageOfItems } from "../../../core/http/paging";
import {
  StaffAccessService,
  type ReadContext,
} from "../../connected-apps/access/staff-access.service";
import { readTool } from "../../mcp/registry/read-tool";
import { ContractsService } from "../build/contracts.service";
import { ContractOptionsService } from "../options/contract-options.service";
import { outlineOf, textPage } from "./contract-outline";

const AREA = "contracts:read";

/** Contracts as a connected app reads them for a member of the team. */
@Injectable()
export class ContractReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly contracts: ContractsService,
    private readonly options: ContractOptionsService,
  ) {}

  tools() {
    return [this.list(), this.get(), this.text(), this.signers()];
  }

  private list() {
    return readTool(
      "list_contracts",
      'List contracts with clients, the ones waiting for your signature first and then the newest, with how many wait for a signature, run, end soon or are drafts. "ending" is signed with its last day within 30 days.',
      contractsInput,
      contractsOutput,
      async (p, { search, clientId, ...query }) => {
        if (clientId !== undefined && !isUuid(clientId)) return nothingFound(query.page);
        const user = await this.access.person(p, AREA);
        const filters = { ...query, q: search, client: clientId, sort: "newest" } as const;
        return this.contracts.page(p.agencyId, user, filters);
      },
    );
  }

  private get() {
    return readTool(
      "get_contract",
      "Read who a contract is between, where it stands, who signs, its sections and what is still missing before it can be sent. Its text comes from read_contract_text. A PDF stays in the portal.",
      contractInput,
      contractOutput,
      async (p, { id }) => {
        const contract = await this.open(p, id);
        return {
          ...contract,
          ...outlineOf(contract),
          missing: missingFrom(contract),
          history: contract.history.slice(0, PAGE_SIZE),
        };
      },
    );
  }

  private text() {
    return readTool(
      "read_contract_text",
      "Read the text of a contract in the order it is printed, a page at a time.",
      contractTextInput,
      contractTextOutput,
      async (p, { id, page }) => textPage((await this.open(p, id)).text, page),
    );
  }

  private signers() {
    return readTool(
      "list_contract_signers",
      "List who can be asked to sign a contract that isn't sent yet, for the agency or the client.",
      contractSignersInput,
      contractSignersOutput,
      async (p, { id, side, page }) => {
        const user = await this.access.person(p, AREA);
        const { staff, client } = await this.options.signers(p.agencyId, user, id);
        return pageOfItems(side === "agency" ? staff : client, page);
      },
      (holds) => holds.has("contracts.create"),
    );
  }

  private async open(p: ReadContext, id: string) {
    return this.contracts.open(p.agencyId, await this.access.person(p, AREA), id);
  }
}

const nothingFound = (page: number) => ({
  ...pageFrom([], 0, page),
  counts: { waiting: 0, signed: 0, ending: 0, draft: 0 },
});

const missingFrom = (contract: ContractDetail) =>
  contractBlanks(contract.source, contract).map((blank) =>
    blank.part === "own" ? `ownSections.${blank.input}` : blank.part,
  );
