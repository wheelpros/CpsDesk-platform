import { expect, it } from "vitest";
import {
  addOwnSection,
  addSections,
  emptyText,
  removeOwnSection,
  removeSection,
  writeField,
  writeOwnSection,
} from "./text-edits";

it("adds a section once however often it is chosen", () => {
  const added = addSections(["law", "revisions"])(addSections(["law"])(emptyText()));
  expect(added.sections).toEqual(["law", "revisions"]);
});

it("keeps what was written in a section that is taken out", () => {
  const written = writeField("governingLaw", "Egypt")(addSections(["law"])(emptyText()));
  expect(removeSection("law")(written)).toEqual({
    fields: { governingLaw: "Egypt" },
    sections: [],
    own: [],
  });
});

it("writes and removes the team's own sections one by one", () => {
  const both = addOwnSection("b")(addOwnSection("a")(emptyText()));
  const written = writeOwnSection("b", { title: "Hosting" })(both);
  expect(removeOwnSection("a")(written).own).toEqual([{ id: "b", title: "Hosting", text: "" }]);
});
