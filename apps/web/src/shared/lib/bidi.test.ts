import { describe, expect, it } from "vitest";
import { isolate, placeholderFor } from "./bidi";

describe("isolate", () => {
  it("wraps the value in first-strong and pop isolates", () => {
    expect(isolate("emma@acme.test")).toBe("⁨emma@acme.test⁩");
  });
});

describe("placeholderFor", () => {
  it("keeps a real placeholder", () => {
    expect(placeholderFor("auto", "Search")).toBe("Search");
  });

  it("gives an empty free-text field a blank one", () => {
    expect(placeholderFor("auto", undefined)).toBe(" ");
  });

  it("leaves other fields alone", () => {
    expect(placeholderFor("ltr", undefined)).toBeUndefined();
    expect(placeholderFor(undefined, undefined)).toBeUndefined();
  });
});
