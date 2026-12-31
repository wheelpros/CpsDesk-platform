import { contractBlanks } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { contractBody, wording } from "../../../api/support/contract-fixtures";

const draft = (overrides = {}) => ({ ...contractBody(crypto.randomUUID()), ...overrides });
const partsOf = (...input: Parameters<typeof contractBlanks>) =>
  contractBlanks(...input).map((blank) => blank.part);

describe("what is missing before a contract can be sent", () => {
  it("is nothing once every required part is written", () => {
    expect(contractBlanks("written", draft())).toEqual([]);
  });

  it("names the parts left empty, blank spaces included", () => {
    const text = wording();
    const fields = { ...text.fields, purpose: "  " };
    const parts = partsOf("written", draft({ title: " ", text: { ...text, fields } }));
    expect(parts).toEqual(["title", "purpose"]);
  });

  it("asks for a section's parts only when the section is in", () => {
    const parts = (sections: string[]) =>
      partsOf("written", draft({ text: wording({ sections } as never) }));
    expect(parts([])).toEqual([]);
    expect(parts(["law"])).toContain("governingLaw");
  });

  it("wants an end after the start", () => {
    const backwards = { startsOn: "2027-02-01", endsOn: "2027-02-01" };
    expect(partsOf("written", draft(backwards))).toEqual(["endsOn"]);
    expect(partsOf("pdf", draft({ startsOn: null, endsOn: null }))).toEqual(["startsOn", "endsOn"]);
  });

  it("wants only a name and dates of an uploaded contract", () => {
    const text = { fields: {}, sections: [], own: [] };
    expect(contractBlanks("pdf", draft({ text }))).toEqual([]);
  });

  it("points at the unfinished half of a section of their own", () => {
    const id = crypto.randomUUID();
    const text = wording({ own: [{ id, title: "Travel", text: "" }] });
    expect(contractBlanks("written", draft({ text }))).toEqual([
      { part: "own", id, input: "text" },
    ]);
  });
});
