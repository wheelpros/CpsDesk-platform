import { describe, expect, it } from "vitest";
import { withParams } from "./with-params";

describe("withParams", () => {
  it("leaves unset and empty values out", () => {
    expect(withParams("/leads", { page: 2, q: "", status: null, inquiry: undefined })).toBe(
      "/leads?page=2",
    );
  });

  it("keeps the bare path when nothing is set", () => {
    expect(withParams("/leads", { q: "" })).toBe("/leads");
  });

  it("encodes what it is given", () => {
    expect(withParams("/leads", { q: "a&b", workable: true })).toBe("/leads?q=a%26b&workable=true");
  });
});
