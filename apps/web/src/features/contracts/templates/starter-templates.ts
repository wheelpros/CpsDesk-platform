import { OPTIONAL_CONTRACT_SECTIONS, type ContractType, type Locale } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import type { ContractStart } from "../form/draft/contract-draft";
import { standardFields } from "../wording/standard-wording";

/** Ready from the first day. An agency that changes one keeps its own copy. */
const STARTER_TYPES = {
  website: "project",
  service: "service",
  support: "support",
} as const satisfies Record<string, ContractType>;
export type StarterKey = keyof typeof STARTER_TYPES;
export const STARTER_KEYS = Object.keys(STARTER_TYPES) as StarterKey[];

export const isStarter = (key: string | undefined): key is StarterKey =>
  (STARTER_KEYS as (string | undefined)[]).includes(key);

export const starterType = (key: StarterKey): ContractType => STARTER_TYPES[key];

/** Every section with its standard wording, in the language `t` speaks. */
export const startFromStarter = (
  key: StarterKey,
  language: Locale,
  t: TFunction,
): ContractStart => ({
  type: starterType(key),
  language,
  text: { fields: standardFields(t), sections: [...OPTIONAL_CONTRACT_SECTIONS], own: [] },
});
