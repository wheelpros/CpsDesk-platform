import type {
  ContractField,
  ContractText,
  OptionalContractSection,
  OwnContractSection,
} from "@cpsdesk/contracts";

/* Changes to a contract's wording. Each answers with the text as it is after. */

export type TextEdit = (text: ContractText) => ContractText;

export const emptyText = (): ContractText => ({ fields: {}, sections: [], own: [] });

export const writeField =
  (field: ContractField, value: string): TextEdit =>
  (text) => ({ ...text, fields: { ...text.fields, [field]: value } });

/** What was written stays, in case the section comes back. */
export const removeSection =
  (section: OptionalContractSection): TextEdit =>
  (text) => ({ ...text, sections: text.sections.filter((key) => key !== section) });

export const addSections =
  (sections: readonly OptionalContractSection[]): TextEdit =>
  (text) => ({ ...text, sections: [...new Set([...text.sections, ...sections])] });

export const addOwnSection =
  (id: string): TextEdit =>
  (text) => ({ ...text, own: [...text.own, { id, title: "", text: "" }] });

export const writeOwnSection =
  (id: string, change: Partial<Omit<OwnContractSection, "id">>): TextEdit =>
  (text) => ({
    ...text,
    own: text.own.map((section) => (section.id === id ? { ...section, ...change } : section)),
  });

export const removeOwnSection =
  (id: string): TextEdit =>
  (text) => ({ ...text, own: text.own.filter((section) => section.id !== id) });
