import type {
  ContractDetail,
  ContractDraft,
  ContractParties,
  ContractParty,
  ContractTemplate,
  Locale,
} from "@cpsdesk/contracts";
import { addSections, emptyText } from "../text/text-edits";

/** What of a saved contract can be written, apart from the rest the API says about it. */
export const draftOf = (contract: ContractDetail): ContractDraft => ({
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

/** What a template brings to a new contract. */
export type ContractStart = Pick<ContractTemplate, "type" | "language" | "text">;

/** Nothing written yet. Revisions are asked about like the basic sections, until they are left out. */
export const emptyStart = (language: Locale): ContractStart => ({
  type: "project",
  language,
  text: addSections(["revisions"])(emptyText()),
});

export const newDraft = (
  { client, firstParty, secondParty }: ContractParties,
  start: ContractStart,
): ContractDraft => ({
  clientId: client.id,
  title: "",
  startsOn: null,
  endsOn: null,
  firstParty,
  secondParty,
  ...start,
});

export type PartySide = "firstParty" | "secondParty";

export const writeParty =
  (side: PartySide, change: Partial<ContractParty>) =>
  (draft: ContractDraft): ContractDraft => ({ ...draft, [side]: { ...draft[side], ...change } });
