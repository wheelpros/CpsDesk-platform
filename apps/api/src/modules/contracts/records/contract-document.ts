import {
  CONTRACT_SECTIONS,
  contractTextSchema,
  localeSchema,
  sectionsIn,
  type ContractFile,
  type ContractText,
  type Locale,
} from "@cpsdesk/contracts";
import type { contracts } from "@cpsdesk/db";

type ContractRow = typeof contracts.$inferSelect;

export const textOf = (row: Pick<ContractRow, "wording">): ContractText =>
  contractTextSchema.parse(row.wording);

/** For the client. The wording of a section that was taken out stays with the team. */
export function printedTextOf(row: Pick<ContractRow, "wording">): ContractText {
  const text = textOf(row);
  const printed = sectionsIn(text.sections).flatMap((key): readonly string[] => [
    ...CONTRACT_SECTIONS[key].fields,
  ]);
  const fields = Object.entries(text.fields).filter(([field]) => printed.includes(field));
  return { ...text, fields: Object.fromEntries(fields) };
}

export const languageOf = (row: Pick<ContractRow, "language">): Locale =>
  localeSchema.parse(row.language);

/** The uploaded PDF, if the contract is one. */
export function fileOf(row: ContractRow): ContractFile | null {
  if (!row.fileName || !row.fileSizeBytes || !row.fileSha256) return null;
  const url = `/api/contracts/${row.id}/file`;
  return {
    name: row.fileName,
    sizeBytes: row.fileSizeBytes,
    previewUrl: `${url}/preview?v=${row.fileSha256.slice(0, 12)}`,
    downloadUrl: `${url}/download`,
  };
}

/** What both sides read, whichever of them is asking. */
export const documentOf = (row: ContractRow) => ({
  language: languageOf(row),
  firstParty: row.firstParty,
  secondParty: row.secondParty,
  message: row.message,
  changesNote: row.changesNote,
});
