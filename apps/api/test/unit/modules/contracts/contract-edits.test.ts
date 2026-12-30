import { describe, expect, it } from "vitest";
import type { ContractDraft } from "@cpsdesk/contracts";
import { replacedParts, withEdits } from "../../../../src/modules/contracts/mcp/contract-edits";

const party = { name: "", legalStatus: "", registration: "", address: "", email: "", phone: "" };
const draft: ContractDraft = {
  clientId: "8f2c7c1e-4a55-4c0e-9a55-0f5c1f5b7a10",
  title: "Website",
  type: "project",
  language: "en",
  startsOn: "2027-01-01",
  endsOn: "2027-12-31",
  firstParty: { ...party, name: "Studio" },
  secondParty: { ...party, name: "Northwind", phone: "+44 20 7946 0000" },
  text: {
    fields: { price: "5,000", scopeIncluded: "A website" },
    sections: ["revisions"],
    own: [{ id: "2b1f6a34-0d6e-4f53-8a4e-5f1d9d1c2e33", title: "Photos", text: "Two days" }],
  },
};

describe("withEdits", () => {
  it("changes only what is given", () => {
    expect(withEdits(draft, {})).toEqual(draft);
    const edited = withEdits(draft, {
      endsOn: null,
      secondParty: { registration: "12345" },
      wording: { price: "6,000" },
    });
    expect(edited).toEqual({
      ...draft,
      endsOn: null,
      secondParty: { ...draft.secondParty, registration: "12345" },
      text: { ...draft.text, fields: { price: "6,000", scopeIncluded: "A website" } },
    });
  });

  it("adds the section a part belongs to, and keeps only the sections named", () => {
    const sectionsAfter = (edits: Parameters<typeof withEdits>[1]) =>
      withEdits(draft, edits).text.sections;
    expect(sectionsAfter({ wording: { terminationRights: "In writing" } })).toEqual([
      "revisions",
      "termination",
    ]);
    expect(sectionsAfter({ wording: { terminationRights: "" } })).toEqual(["revisions"]);
    expect(sectionsAfter({ sections: ["law"] })).toEqual(["law"]);
    expect(sectionsAfter({ sections: [] })).toEqual([]);
  });

  it("puts the team's own sections in place of the ones there", () => {
    const { own } = withEdits(draft, { ownSections: [{ title: "Travel", text: "At cost" }] }).text;
    expect(own).toEqual([{ id: expect.any(String), title: "Travel", text: "At cost" }]);
  });
});

describe("replacedParts", () => {
  it("names the parts whose text is lost, not those written for the first time", () => {
    const wording = { price: "6,000", scopeIncluded: "A website", purpose: "New" };
    expect(replacedParts(draft, { wording })).toEqual(["price"]);
    expect(replacedParts(draft, { ownSections: [] })).toEqual(["ownSections"]);
    expect(replacedParts(draft, {})).toEqual([]);
  });
});
