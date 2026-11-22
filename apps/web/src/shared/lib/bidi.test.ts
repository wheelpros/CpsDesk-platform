import { describe, expect, it } from "vitest";
import { isolate } from "./bidi";

describe("isolate", () => {
  it("wraps the value in first-strong and pop isolates", () => {
    expect(isolate("emma@acme.test")).toBe("⁨emma@acme.test⁩");
  });
});
