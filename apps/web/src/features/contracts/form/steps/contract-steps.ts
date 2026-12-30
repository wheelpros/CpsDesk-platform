import {
  CONTRACT_SECTIONS,
  EXTRA_CONTRACT_SECTIONS,
  type ContractBlank,
  type ContractField,
  type ContractSection,
} from "@cpsdesk/contracts";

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

/** The step where something still missing is written. */
export function stepOfBlank({ part }: ContractBlank): ContractStep {
  if (part === "title") return "name";
  if (part === "startsOn" || part === "endsOn") return "dates";
  return (
    CONTRACT_STEPS.find((step) =>
      STEP_SECTIONS[step].some((section) => isFieldOf(section, part)),
    ) ?? "more"
  );
}
