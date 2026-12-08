import { describe, expect, it } from "vitest";
import { keyBytes } from "./browser-push";

describe("keyBytes", () => {
  it("reads URL-safe base64 without padding", () => {
    expect([...keyBytes("-_8")]).toEqual([251, 255]);
    expect([...keyBytes("AQID")]).toEqual([1, 2, 3]);
  });
});
