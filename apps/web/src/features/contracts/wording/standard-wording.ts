import { CONTRACT_FIELDS, type ContractField, type ContractText } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";

/** What only the person knows about a new contract. The rest has a standard wording. */
const FRESH_FIELDS = ["purpose", "scopeIncluded", "price", "schedule", "milestones"] as const;
type FreshField = (typeof FRESH_FIELDS)[number];
/** The number of rounds is counted, so it has forms of its own in every language. */
export type StandardField = Exclude<ContractField, FreshField | "revisionCount">;

const STANDARD_FIELDS = CONTRACT_FIELDS.filter(
  (field): field is StandardField =>
    field !== "revisionCount" && !(FRESH_FIELDS as readonly string[]).includes(field),
);

/** Rounds of changes offered as quick answers. */
export const REVISION_ROUNDS = [1, 2, 3, 5] as const;
export const roundsText = (t: TFunction, count: number) => t("contracts.wording.rounds", { count });

const USUAL_ROUNDS = 3;

/** The standard wording of a contract, in the language `t` speaks. */
export const standardFields = (t: TFunction): ContractText["fields"] => ({
  ...Object.fromEntries(STANDARD_FIELDS.map((field) => [field, t(`contracts.wording.${field}`)])),
  revisionCount: roundsText(t, USUAL_ROUNDS),
});

/** Every ready-made text, in an order that is the same in all languages. */
const readyTexts = (t: TFunction) => [
  ...STANDARD_FIELDS.map((field) => t(`contracts.wording.${field}`)),
  ...REVISION_ROUNDS.map((count) => roundsText(t, count)),
];

/** Moves ready-made texts to another language. What the person wrote themselves stays as it is. */
export function inLanguage(text: ContractText, from: TFunction, to: TFunction): ContractText {
  const before = readyTexts(from);
  const after = readyTexts(to);
  const fields = Object.entries(text.fields).map(([field, value]) => {
    const at = before.indexOf(value);
    return [field, at < 0 ? value : after[at]];
  });
  return { ...text, fields: Object.fromEntries(fields) };
}
