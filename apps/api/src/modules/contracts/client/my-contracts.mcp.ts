import { Injectable } from "@nestjs/common";
import {
  contractInput,
  contractTextInput,
  contractTextOutput,
  myContractOutput,
  myContractsInput,
  myContractsOutput,
} from "@cpsdesk/contracts";
import { ClientPersonService } from "../../mcp/client/client-person";
import { readTool } from "../../mcp/registry/read-tool";
import { outlineOf, textPage } from "../mcp/contract-outline";
import { MyContractsService } from "./my-contracts.service";

/** Contracts as a connected app reads them for a client. Signing and answering stay in the portal. */
@Injectable()
export class MyContractReads {
  constructor(
    private readonly people: ClientPersonService,
    private readonly contracts: MyContractsService,
  ) {}

  tools() {
    return [
      readTool(
        "list_my_contracts",
        "List the contracts sent to your company, the ones waiting for your signature first. Signing happens in the portal.",
        myContractsInput,
        myContractsOutput,
        async (p, { search, ...query }) =>
          this.contracts.page(p.agencyId, await this.people.of(p), {
            ...query,
            q: search,
            sort: "newest",
          }),
      ),
      readTool(
        "get_my_contract",
        "Read who a contract sent to your company is between, where it stands, who signs and its sections. Its text comes from read_my_contract_text. A PDF stays in the portal.",
        contractInput,
        myContractOutput,
        async (p, { id }) => {
          const contract = await this.contracts.read(p.agencyId, await this.people.of(p), id);
          return { ...contract, ...outlineOf(contract) };
        },
      ),
      readTool(
        "read_my_contract_text",
        "Read the text of a contract sent to your company in the order it is printed, a page at a time.",
        contractTextInput,
        contractTextOutput,
        async (p, { id, page }) => {
          const { text } = await this.contracts.read(p.agencyId, await this.people.of(p), id);
          return textPage(text, page);
        },
      ),
    ];
  }
}
