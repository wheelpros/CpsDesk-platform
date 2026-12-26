import { expect, it } from "vitest";
import { parseClarityProject } from "./clarity-project";

it("hides the text unless the site says to show it", () => {
  expect(parseClarityProject("abc123xyz")).toEqual({ id: "abc123xyz", showsText: false });
  expect(parseClarityProject("abc123xyz show-text")).toEqual({ id: "abc123xyz", showsText: true });
});

it.each(["", " show-text", "<!doctype html>", "../evil", "abc 123"])(
  "has no project for %j",
  (answer) => {
    expect(parseClarityProject(answer)).toBeNull();
  },
);
