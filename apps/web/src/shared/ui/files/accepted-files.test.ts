import { DOCUMENT_MAX_BYTES } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { ACCEPTED } from "./accepted-files";

const picture = new File(["x"], "photo.png", { type: "image/png" });
const sheet = new File(["x"], "calls.XLSX");
const archive = new File(["x"], "brand assets.zip");
const program = new File(["x"], "setup.exe");
const huge = new File([new Uint8Array(DOCUMENT_MAX_BYTES + 1)], "big.pdf");

describe("which files a list takes", () => {
  it("takes pictures and documents together where either is fine", () => {
    expect(ACCEPTED.any.problem(picture)).toBeNull();
    expect(ACCEPTED.any.problem(sheet)).toBeNull();
    expect(ACCEPTED.any.problem(program)).toBe("projects.files.anyType");
    expect(ACCEPTED.any.problem(huge)).toBe("projects.files.documentTooBig");
  });

  it("keeps pictures out of a list of documents", () => {
    expect(ACCEPTED.documents.problem(sheet)).toBeNull();
    expect(ACCEPTED.documents.problem(archive)).toBeNull();
    expect(ACCEPTED.documents.problem(picture)).toBe("projects.files.documentType");
  });
});
