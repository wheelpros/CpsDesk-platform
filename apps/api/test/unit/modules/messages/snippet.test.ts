import { describe, expect, it } from "vitest";
import { snippetOf } from "../../../../src/modules/messages/search/snippet";

describe("snippetOf", () => {
  it("keeps a short message whole, on one line", () => {
    expect(snippetOf("The logo\n\nis ready", "LOGO")).toBe("The logo is ready");
  });

  it("starts on a whole word before a match far into the message", () => {
    const body = `${"word ".repeat(20)}the invoice is attached`;
    const snippet = snippetOf(body, "invoice");
    expect(snippet.startsWith("…word")).toBe(true);
    expect(snippet).toContain("the invoice is attached");
  });

  it("ends with an ellipsis when the message goes on", () => {
    const snippet = snippetOf(`invoice ${"x".repeat(300)}`, "invoice");
    expect(snippet.endsWith("…")).toBe(true);
    expect(snippet.length).toBeLessThan(120);
  });
});
