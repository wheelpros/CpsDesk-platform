import { expect, it } from "vitest";
import { parseProjectId } from "./project-id";

it("reads a Clarity project ID", () => {
  expect(parseProjectId("abc123xyz")).toBe("abc123xyz");
});

it.each(["", "<!doctype html>", "../evil", "abc 123"])("has no project for %j", (text) => {
  expect(parseProjectId(text)).toBeNull();
});
