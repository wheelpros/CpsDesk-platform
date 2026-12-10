import { describe, expect, it } from "vitest";
import { formatList } from "./lists";

describe("formatList", () => {
  it("joins with the reader's own words and punctuation", () => {
    expect(formatList(["a", "b", "c"], "en")).toBe("a, b and c");
    expect(formatList(["a", "b", "c"], "ar")).toBe("a وb وc");
    expect(formatList(["a", "b", "c"], "fr")).toBe("a, b et c");
    expect(formatList(["a", "b", "c"], "de")).toBe("a, b und c");
    expect(formatList(["a", "b", "c"], "es")).toBe("a, b y c");
    expect(formatList(["a", "b", "c"], "it")).toBe("a, b e c");
  });

  it("leaves a single item alone", () => {
    expect(formatList(["a"], "ar")).toBe("a");
  });
});
