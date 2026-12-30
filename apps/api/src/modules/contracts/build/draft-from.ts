import type { ContractDetail, ContractDraft } from "@cpsdesk/contracts";

/** What of a contract can be written again, for a new one or an edit. An uploaded one has no text. */
export const draftFrom = (contract: ContractDetail): ContractDraft => ({
  clientId: contract.client.id,
  title: contract.title,
  type: contract.type,
  language: contract.language,
  startsOn: contract.startsOn,
  endsOn: contract.endsOn,
  firstParty: contract.firstParty,
  secondParty: contract.secondParty,
  text: contract.text,
});
