import { describe, expect, it } from "vitest";
import { pageList } from "./page-list";

describe("pageList", () => {
  it("shows every page when there are few", () => {
    expect(pageList(1, 1, 1)).toEqual([1]);
    expect(pageList(3, 5, 1)).toEqual([1, 2, 3, 4, 5]);
  });

  it("keeps the first, the last and the neighbours, with gaps between", () => {
    expect(pageList(12, 24, 1)).toEqual([1, "gap", 11, 12, 13, "gap", 24]);
    expect(pageList(1, 24, 1)).toEqual([1, 2, "gap", 24]);
    expect(pageList(24, 24, 1)).toEqual([1, "gap", 23, 24]);
  });

  it("shows a page rather than dots that would hide only that page", () => {
    expect(pageList(4, 24, 1)).toEqual([1, 2, 3, 4, 5, "gap", 24]);
    expect(pageList(3, 5, 0)).toEqual([1, 2, 3, 4, 5]);
  });

  it("shows only the first, the current and the last when space is short", () => {
    expect(pageList(12, 24, 0)).toEqual([1, "gap", 12, "gap", 24]);
  });
});
