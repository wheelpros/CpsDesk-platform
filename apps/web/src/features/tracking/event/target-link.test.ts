import { describe, expect, it } from "vitest";
import { targetLink } from "./target-link";

const id = "6f3c3e0a-0c2b-4d8e-9b1a-2f6a1c0d4e5f";

describe("where a change's record opens", () => {
  it("opens the record's own page", () => {
    expect(targetLink({ type: "project", id, label: "Site", exists: true })).toMatchObject({
      to: "/projects/$id",
      params: { id },
    });
    expect(targetLink({ type: "form", id, label: "Brief", exists: true })).toMatchObject({
      to: "/forms",
      search: { open: id },
    });
  });

  it("opens a contract, but not a template of one", () => {
    const contract = { type: "contract", id, label: "Website", exists: true } as const;
    expect(targetLink(contract)).toMatchObject({
      to: "/documents/contracts/$id",
      params: { id },
    });
    expect(targetLink({ ...contract, type: "contract_template" })).toBeNull();
  });

  it("links nothing once the record is deleted", () => {
    expect(targetLink({ type: "project", id, label: "Site", exists: false })).toBeNull();
  });

  it("links nothing for records without a page", () => {
    expect(targetLink({ type: "phase", id, label: "Design", exists: true })).toBeNull();
    expect(targetLink({ type: null, id: null, label: null, exists: false })).toBeNull();
  });
});
