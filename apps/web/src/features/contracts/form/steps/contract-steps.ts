import {
  CONTRACT_SECTIONS,
  EXTRA_CONTRACT_SECTIONS,
  type ContractBlank,
  type ContractField,
  type ContractSection,
} from "@cpsdesk/contracts";
import type { ContractPlace } from "../parts/contract-place";

/** One question at a time, in the order people know the answers. */
export const CONTRACT_STEPS = [
  "client",
  "name",
  "work",
  "money",
  "dates",
  "revisions",
  "more",
  "send",
] as const;
export type ContractStep = (typeof CONTRACT_STEPS)[number];

/** The sections each step writes. The client step holds the parties, and the last one the signatures. */
export const STEP_SECTIONS: Record<ContractStep, readonly ContractSection[]> = {
  client: ["parties"],
  name: ["introduction"],
  work: ["purpose", "scope", "obligations"],
  money: ["payment"],
  dates: ["duration", "delivery"],
  revisions: ["revisions"],
  more: EXTRA_CONTRACT_SECTIONS,
  send: ["signatures"],
};

const isFieldOf = (section: ContractSection, part: string) =>
  (CONTRACT_SECTIONS[section].fields as readonly ContractField[]).some((field) => field === part);

/** The step where a part of the contract is written. */
export function stepOf({ part }: ContractPlace): ContractStep {
  switch (part) {
    case "title":
    case "type":
      return "name";
    case "startsOn":
    case "endsOn":
      return "dates";
    case "firstParty":
    case "secondParty":
      return "client";
    case "signatures":
      return "send";
    default:
      return (
        CONTRACT_STEPS.find((step) =>
          STEP_SECTIONS[step].some((section) => isFieldOf(section, part)),
        ) ?? "more"
      );
  }
}

/** What is missing, gathered under the steps that ask for it, in their order. */
export function blanksByStep(blanks: readonly ContractBlank[]) {
  return CONTRACT_STEPS.flatMap((step) => {
    const missing = blanks.filter((blank) => stepOf(blank) === step);
    const [first] = missing;
    return first ? [{ step, first, missing }] : [];
  });
}
