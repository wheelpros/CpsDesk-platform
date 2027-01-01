import type { ContractDraft } from "./requests";
import {
  CONTRACT_SECTIONS,
  isRequiredField,
  sectionsIn,
  type ContractField,
  type ContractSection,
} from "./sections";
import type { ContractSource } from "./replies";

/** Something still to be filled in before a contract can be sent. */
export type ContractBlank =
  | { part: "title" | "startsOn" | "endsOn" | ContractField }
  | { part: "own"; id: string; input: "title" | "text" };

type About = Pick<ContractDraft, "title" | "startsOn" | "endsOn">;
type Written = About & Pick<ContractDraft, "text">;

/** An uploaded PDF brings its own text, so only its name and dates are needed. */
export function contractBlanks(source: ContractSource, draft: Written): ContractBlank[] {
  const about = aboutBlanks(draft);
  if (source !== "written") return about;
  const { fields, sections, own } = draft.text;
  return [
    ...about,
    ...sectionsIn(sections).flatMap((key) =>
      requiredFields(key)
        .filter((field) => !fields[field]?.trim())
        .map((part) => ({ part })),
    ),
    ...own.flatMap((section) =>
      (["title", "text"] as const)
        .filter((input) => !section[input].trim())
        .map((input) => ({ part: "own" as const, id: section.id, input })),
    ),
  ];
}

/** What every contract that leaves the team's hands has: a name, and an end after its start. */
export function aboutBlanks({ title, startsOn, endsOn }: About): ContractBlank[] {
  const blanks: ContractBlank[] = [];
  if (!title.trim()) blanks.push({ part: "title" });
  if (!startsOn) blanks.push({ part: "startsOn" });
  if (!endsOn || (startsOn && endsOn <= startsOn)) blanks.push({ part: "endsOn" });
  return blanks;
}

const requiredFields = (key: ContractSection): ContractField[] =>
  [...CONTRACT_SECTIONS[key].fields].filter((field) => isRequiredField(key, field));
