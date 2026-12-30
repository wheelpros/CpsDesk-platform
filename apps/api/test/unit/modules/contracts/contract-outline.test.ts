import { describe, expect, it } from "vitest";
import {
  CONTRACT_TEXT_MAX_LENGTH,
  contractOutput,
  myContractOutput,
  type ContractText,
} from "@cpsdesk/contracts";
import { outlineOf, textPage } from "../../../../src/modules/contracts/mcp/contract-outline";

const text = (overrides: Partial<ContractText> = {}): ContractText => ({
  fields: { price: "5,000", background: "Both sides met.", governingLaw: "England" },
  sections: [],
  own: [{ id: "2b1f6a34-0d6e-4f53-8a4e-5f1d9d1c2e33", title: "Photos", text: "Two days" }],
  ...overrides,
});

describe("textPage", () => {
  it("reads in the printed order, without sections the contract doesn't have", () => {
    expect(textPage(text(), 1)).toEqual({
      items: [
        { section: "introduction", part: "background", text: "Both sides met." },
        { section: "payment", part: "price", text: "5,000" },
        { section: "own", part: "Photos", text: "Two days" },
      ],
      page: 1,
      pageCount: 1,
    });
    expect(textPage(text({ sections: ["law"] }), 1).items).toHaveLength(4);
  });

  it("splits long text into replies that fit, and loses none of it", () => {
    const long = "ع".repeat(CONTRACT_TEXT_MAX_LENGTH);
    const fields = { background: long, purpose: long, scopeIncluded: long, price: "5,000" };
    const whole = text({ fields });
    const { pageCount } = textPage(whole, 1);
    const pages = Array.from({ length: pageCount }, (_, at) => textPage(whole, at + 1));
    expect(pages.flatMap(({ items }) => items.map(({ part }) => part))).toEqual([
      "background",
      "purpose",
      "scopeIncluded",
      "price",
      "Photos",
    ]);
    for (const page of pages) {
      const reply = JSON.stringify({ structured: page, text: JSON.stringify(page) });
      expect(Buffer.byteLength(reply)).toBeLessThan(60 * 1024);
    }
  });

  it("has nothing past the end, or when there is no text to read", () => {
    expect(textPage(text(), 2).items).toEqual([]);
    expect(textPage(null, 1)).toEqual({ items: [], page: 1, pageCount: 0 });
  });
});

describe("outlineOf", () => {
  const file = { name: "offer.pdf", sizeBytes: 10, previewUrl: "/p", downloadUrl: "/d" };

  it("names no sections for a PDF, or while the text is held back", () => {
    expect(outlineOf({ text: text(), file: null }).sections).toContain("payment");
    expect(outlineOf({ text: text(), file }).sections).toEqual([]);
    expect(outlineOf({ text: null, file: null }).sections).toEqual([]);
  });

  it("reaches an app with the name of a PDF and no link to it", () => {
    const outline = outlineOf({ text: text(), file });
    for (const { shape } of [contractOutput, myContractOutput])
      expect(shape.file.parse(outline.file)).toEqual({ name: "offer.pdf", sizeBytes: 10 });
  });
});
