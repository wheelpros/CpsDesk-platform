import { expect, it } from "vitest";
import { emptyUpload, toUpload, uploadGaps, type UploadDraft } from "./upload-draft";

const full: UploadDraft = {
  source: "paper",
  client: { id: "c1", name: "Nile Foods" },
  title: " Website ",
  startsOn: "2027-01-01",
  endsOn: "2027-06-30",
  file: new File(["%PDF-"], "signed.pdf", { type: "application/pdf" }),
};

it("names everything that is missing, in the order it is asked", () => {
  expect(uploadGaps(emptyUpload(null))).toEqual(["client", "title", "startsOn", "endsOn", "file"]);
  expect(toUpload(emptyUpload(null), "en")).toBeNull();
});

it("refuses a contract that ends before it starts", () => {
  expect(uploadGaps({ ...full, endsOn: "2027-01-01" })).toEqual(["endsOn"]);
});

it("sends the options apart from the file", () => {
  const [options, file] = toUpload(full, "ar")!;
  expect(options).toEqual({
    source: "paper",
    clientId: "c1",
    title: "Website",
    type: "other",
    language: "ar",
    startsOn: "2027-01-01",
    endsOn: "2027-06-30",
  });
  expect(file.name).toBe("signed.pdf");
});
