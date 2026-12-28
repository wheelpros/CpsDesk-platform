import { expect, it } from "vitest";
import { coverChanges, coverOf } from "./cover-files";

it("carries a new, a removed and an untouched cover as changes to a list of one", () => {
  const file = new File(["x"], "cover.png");
  expect(coverChanges({ file })).toEqual({ add: [file], remove: [] });
  for (const cover of [{ file }, { remove: true as const }, null]) {
    expect(coverOf(coverChanges(cover))).toEqual(cover);
  }
});
