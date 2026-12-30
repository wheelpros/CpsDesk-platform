/* What a contract is made of. The one rule for which parts are asked for, printed and needed. */

interface SectionRule {
  fields: readonly string[];
  /** What has to be written before the contract can be sent. */
  required: readonly string[];
}

const section = <const F extends string>(fields: readonly F[], required: readonly F[] = []) =>
  ({ fields, required }) satisfies SectionRule;

/** Every section in the order it is printed. Sections the team wrote come before the signatures. */
export const CONTRACT_SECTIONS = {
  introduction: section(["background"]),
  parties: section([]),
  purpose: section(["purpose", "outcome"], ["purpose"]),
  scope: section(["scopeIncluded", "scopeExcluded", "scopeAssumptions"], ["scopeIncluded"]),
  obligations: section(["obligationFirst", "obligationSecond"], ["obligationFirst"]),
  payment: section(["price", "deposit", "schedule", "tax", "latePayment"], ["price", "schedule"]),
  // The start and end dates already say how long it lasts.
  duration: section(["term", "renewal", "extension"]),
  delivery: section(["deliverables", "milestones", "acceptance", "dependencies"], ["milestones"]),
  revisions: section(
    [
      "revisionCount",
      "revisionDefinition",
      "revisionIncluded",
      "revisionExcluded",
      "revisionApproval",
    ],
    ["revisionCount"],
  ),
  confidentiality: section(
    ["confidentialInfo", "confidentialUse", "confidentialDuration"],
    ["confidentialInfo"],
  ),
  ownership: section(["existingWork", "createdWork", "licensing"], ["existingWork"]),
  termination: section(
    ["terminationRights", "terminationNotice", "terminationConsequences"],
    ["terminationRights"],
  ),
  breach: section(["breachDefinition", "breachRemedy", "breachConsequences"], ["breachDefinition"]),
  liability: section(["liabilityScope", "liabilityLimits", "liabilityClaims"], ["liabilityScope"]),
  disputes: section(["disputeProcess", "disputeEscalation", "disputeTime"], ["disputeProcess"]),
  law: section(["governingLaw", "jurisdiction"], ["governingLaw"]),
  amendments: section(
    ["amendmentMethod", "amendmentApproval", "amendmentEffective"],
    ["amendmentMethod"],
  ),
  signatures: section([]),
} as const;

export type ContractSection = keyof typeof CONTRACT_SECTIONS;
export type ContractField = (typeof CONTRACT_SECTIONS)[ContractSection]["fields"][number];

export const CONTRACT_SECTION_KEYS = Object.keys(CONTRACT_SECTIONS) as ContractSection[];
export const CONTRACT_FIELDS = CONTRACT_SECTION_KEYS.flatMap(
  (key): readonly ContractField[] => CONTRACT_SECTIONS[key].fields,
) as [ContractField, ...ContractField[]];

/** Sections nobody has to have. The rest are in every written contract. */
export const EXTRA_CONTRACT_SECTIONS = [
  "confidentiality",
  "ownership",
  "termination",
  "breach",
  "liability",
  "disputes",
  "law",
  "amendments",
] as const satisfies readonly ContractSection[];
export const OPTIONAL_CONTRACT_SECTIONS = [
  "revisions",
  ...EXTRA_CONTRACT_SECTIONS,
] as const satisfies readonly ContractSection[];
export type ExtraContractSection = (typeof EXTRA_CONTRACT_SECTIONS)[number];
export type OptionalContractSection = (typeof OPTIONAL_CONTRACT_SECTIONS)[number];

const ONE_LINE_FIELDS: readonly ContractField[] = [
  "price",
  "revisionCount",
  "governingLaw",
  "jurisdiction",
];
export const isOneLineField = (field: ContractField) => ONE_LINE_FIELDS.includes(field);

const isOptional = (key: ContractSection): key is OptionalContractSection =>
  (OPTIONAL_CONTRACT_SECTIONS as readonly ContractSection[]).includes(key);

/** The sections this contract has, in the order they are printed. */
export const sectionsIn = (chosen: readonly OptionalContractSection[]): ContractSection[] =>
  CONTRACT_SECTION_KEYS.filter((key) => !isOptional(key) || chosen.includes(key));

export const isRequiredField = (section: ContractSection, field: ContractField) =>
  (CONTRACT_SECTIONS[section].required as readonly ContractField[]).includes(field);
