import {
  CONTRACT_SECTIONS,
  sectionsIn,
  type ContractFile,
  type ContractText,
} from "@cpsdesk/contracts";

interface Readable {
  text: ContractText | null;
  file: ContractFile | null;
}

/** Which sections a contract has, for an app to know what it can read or write. */
export const outlineOf = ({ text, file }: Readable) => ({
  sections: text && !file ? sectionsIn(text.sections) : [],
  file,
});

/** A reply holds 64 KB and carries its text twice, so a page stays well under half of that. */
const PAGE_BYTES = 20_000;

/** The written parts in the order they are printed, a page at a time. A page has at least one. */
export function textPage(text: ContractText | null, page: number) {
  const pages: Part[][] = [];
  let size = PAGE_BYTES;
  for (const part of text ? writtenParts(text) : []) {
    const bytes = Buffer.byteLength(JSON.stringify(part));
    size += bytes;
    if (size > PAGE_BYTES) {
      pages.push([]);
      size = bytes;
    }
    pages.at(-1)!.push(part);
  }
  return { items: pages[page - 1] ?? [], page, pageCount: pages.length };
}

interface Part {
  section: string;
  part: string;
  text: string;
}

const writtenParts = ({ fields, sections, own }: ContractText): Part[] => [
  ...sectionsIn(sections).flatMap((section) =>
    CONTRACT_SECTIONS[section].fields.flatMap((part) => {
      const text = fields[part];
      return text ? [{ section, part, text }] : [];
    }),
  ),
  ...own.map(({ title, text }) => ({ section: "own", part: title, text })),
];
