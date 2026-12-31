import { Injectable } from "@nestjs/common";
import type { ContractDetail } from "@cpsdesk/contracts";
import { change, requireChange } from "../../mcp/changes/change";
import { ContractsService } from "../build/contracts.service";
import { draftFrom } from "../build/draft-from";
import { ContractOptionsService } from "../options/contract-options.service";
import { ContractSigningService } from "../signing/contract-signing.service";
import { replacedParts, withEdits, writesText } from "./contract-edits";

/** Contracts as a connected app writes and sends them. It never signs one: a person does. */
@Injectable()
export class ContractChanges {
  constructor(
    private readonly contracts: ContractsService,
    private readonly options: ContractOptionsService,
    private readonly signing: ContractSigningService,
  ) {}

  tools() {
    return [this.create(), this.update(), this.send(), this.takeBack()];
  }

  private create() {
    return change(
      "create_contract_draft",
      "Start a contract with a client as a draft only the team sees. Lines of the parties left out come from the last contract or the profiles. Add long text afterwards with update_contract.",
      async ({ agency, user, actor }, { clientId, title, type, language, ...edits }) => {
        const { firstParty, secondParty } = await this.options.parties(agency.id, user, clientId);
        const about = { clientId, title, type, language, startsOn: null, endsOn: null };
        const text = { fields: {}, sections: [], own: [] };
        const draft = withEdits({ ...about, firstParty, secondParty, text }, edits);
        return {
          state: [firstParty, secondParty],
          apply: async () => (await this.contracts.create(agency.id, user, draft, actor)).id,
        };
      },
    );
  }

  private update() {
    return change(
      "update_contract",
      "Change a contract that is a draft, or that its client asked to change. Only what is given changes. Write a long contract over several updates. The text of a PDF can't be changed.",
      async ({ agency, user }, { id, ...edits }) => {
        requireChange(Object.keys(edits).length > 0);
        const { contract } = await this.contracts.permitted(agency.id, user, id, "edit");
        requireChange(contract.source === "written" || !writesText(edits));
        const { version } = contract;
        const draft = draftFrom(contract);
        return {
          state: version,
          names: { [id]: contract.title },
          about: { ...recognised(contract), replaces: replacedParts(draft, edits) },
          apply: async () => {
            const changed = { ...withEdits(draft, edits), version };
            return (await this.contracts.update(agency.id, user, id, changed)).id;
          },
        };
      },
    );
  }

  private send() {
    return change(
      "send_contract",
      "Send a contract to its client and ask one person on each side to sign it. They get a notification and an email. Nothing is signed by this, even when you are the one who signs: each signs in the portal. Take the signers from list_contract_signers. get_contract must list nothing as missing.",
      async ({ agency, user, actor }, { id, ...input }) => {
        const { contract, staffSigner, clientSigner } = await this.signing.prepareSend(
          agency.id,
          user,
          id,
          input,
        );
        const { version } = contract;
        return {
          state: version,
          names: {
            [id]: contract.title,
            [staffSigner.id]: staffSigner.name,
            [clientSigner.id]: clientSigner.name,
          },
          about: { ...recognised(contract), price: contract.price, ...datesOf(contract) },
          apply: async () => {
            await this.signing.sendUnsigned(agency, user, id, { ...input, version }, actor);
            return id;
          },
        };
      },
    );
  }

  private takeBack() {
    return change(
      "take_back_contract",
      "Take back a contract its client hasn't signed yet. It becomes a draft again, its client no longer sees it, and a signature of the team is removed.",
      async ({ agency, user, actor }, { id }) => {
        const { contract } = await this.contracts.permitted(agency.id, user, id, "takeBack");
        const { version } = contract;
        return {
          state: version,
          names: { [id]: contract.title },
          about: recognised(contract),
          apply: async () => (await this.signing.takeBack(agency.id, user, id, version, actor)).id,
        };
      },
    );
  }
}

/** What a person knows the contract by. */
const recognised = ({ reference, client, status }: ContractDetail) => ({
  reference,
  client: client.name,
  status,
});

const datesOf = ({ startsOn, endsOn }: ContractDetail) => ({ startsOn, endsOn });
