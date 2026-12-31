import type { z } from "zod";
import {
  CONTRACT_SECTIONS,
  OPTIONAL_CONTRACT_SECTIONS,
  type contractChangeInputs,
  type ContractDraft,
  type ContractField,
  type ContractText,
} from "@cpsdesk/contracts";
import { randomUUID } from "node:crypto";

/** What an app writes: any of these, and the rest stays as it is. */
export type ContractEdits = Omit<z.output<(typeof contractChangeInputs)["update_contract"]>, "id">;

export function withEdits(draft: ContractDraft, edits: ContractEdits): ContractDraft {
  const { firstParty, secondParty, wording, sections, ownSections, ...about } = edits;
  return {
    ...draft,
    ...about,
    firstParty: { ...draft.firstParty, ...firstParty },
    secondParty: { ...draft.secondParty, ...secondParty },
    text: textWith(draft.text, { wording, sections, ownSections }),
  };
}

type TextEdits = Pick<ContractEdits, "wording" | "sections" | "ownSections">;

export const writesText = ({ wording, sections, ownSections }: TextEdits) =>
  Boolean(wording ?? sections ?? ownSections);

function textWith(text: ContractText, { wording = {}, sections, ownSections }: TextEdits) {
  const kept = sections ?? text.sections;
  const isWritten = (field: ContractField) => Boolean(wording[field]);
  return {
    fields: { ...text.fields, ...wording },
    // Text in a section the contract doesn't have would never be printed.
    sections: OPTIONAL_CONTRACT_SECTIONS.filter(
      (key) => kept.includes(key) || CONTRACT_SECTIONS[key].fields.some(isWritten),
    ),
    own: ownSections?.map((section) => ({ id: randomUUID(), ...section })) ?? text.own,
  };
}

/** The parts this puts other text in place of, for the person to see before they agree. */
export function replacedParts({ text }: ContractDraft, { wording = {}, ownSections }: TextEdits) {
  const parts = Object.keys(wording) as ContractField[];
  const replaced: string[] = parts.filter(
    (field) => text.fields[field] && text.fields[field] !== wording[field],
  );
  return ownSections && text.own.length ? [...replaced, "ownSections"] : replaced;
}
