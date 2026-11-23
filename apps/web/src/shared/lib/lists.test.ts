import { describe, expect, it } from "vitest";
import { formatList } from "./lists";

describe("formatList", () => {
  it("joins with the reader's own words and punctuation", () => {
    expect(formatList(["a", "b", "c"], "en")).toBe("a, b and c");
    expect(formatList(["a", "b", "c"], "ar")).toBe("a وb وc");
  });

  it("leaves a single item alone", () => {
    expect(formatList(["a"], "ar")).toBe("a");
  });
});
