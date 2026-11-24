import type { LibraryFolder } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { matchingFolders, recentFolders } from "./folder-lists";

const folder = (name: string, lastFileAt: string | null = null): LibraryFolder => ({
  id: name,
  name,
  files: 0,
  lastFileAt,
});
const many = Array.from({ length: 8 }, (_, i) =>
  folder(`Folder ${i}`, i % 2 ? `2026-11-0${i}T00:00:00Z` : null),
);

describe("recentFolders", () => {
  it("is the three used last, newest first", () => {
    expect(recentFolders(many).map((f) => f.name)).toEqual(["Folder 7", "Folder 5", "Folder 3"]);
  });

  it("is empty while the list is short", () => {
    expect(recentFolders(many.slice(0, 6))).toEqual([]);
  });
});

describe("matchingFolders", () => {
  it("matches any part of the name, at most four", () => {
    expect(matchingFolders(many, "FOLDER")).toHaveLength(4);
    expect(matchingFolders([folder("عقود الموردين")], "عقود")).toHaveLength(1);
    expect(matchingFolders(many, "  ")).toEqual([]);
  });
});
