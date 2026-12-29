import { describe, expect, it } from "vitest";
import { sanitizeRichText } from "../../../src/core/html/rich-text";

describe("sanitizeRichText", () => {
  it("keeps plain formatting and lists", () => {
    const html =
      "<p><strong>Bold</strong>, <em>italic</em> and <u>under</u></p><ul><li>One</li></ul>";
    expect(sanitizeRichText(html).html).toBe(html);
  });

  it("stores a list as the editor writes it, without empty paragraphs around it", () => {
    const list = "<ul><li>One</li><li>Two</li></ul>";
    expect(sanitizeRichText(`<p>First</p><p>${list}</p>`).html).toBe(`<p>First</p>${list}`);
  });

  it("keeps a blank line someone left between two lines", () => {
    const html = "<p>First</p><p><br /></p><p>Second</p>";
    expect(sanitizeRichText(html).html).toBe(html);
  });

  it("drops script, handlers, styles and unknown tags (U-03)", () => {
    const { html } = sanitizeRichText(
      '<p onclick="steal()" style="color:red">Hi<script>alert(1)</script><img src=x onerror=alert(1)></p><iframe src="//x"></iframe>',
    );
    expect(html).toBe("<p>Hi</p>");
  });

  it.each([
    "javascript:alert(1)",
    "java\tscript:alert(1)",
    "java&#x09;script:alert(1)",
    " javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "//evil.example/x",
  ])("never keeps a link to %j (U-05)", (href) => {
    const { html } = sanitizeRichText(`<p><a href="${href}">click</a></p>`);
    expect(html).not.toMatch(/href/i);
    expect(html).toBe("<p>click</p>");
  });

  it("keeps web and mail links, opening safely in a new tab", () => {
    expect(sanitizeRichText('<a href="https://example.com/a?b=1">site</a>').html).toBe(
      '<a href="https://example.com/a?b=1" target="_blank" rel="noopener noreferrer nofollow">site</a>',
    );
    expect(sanitizeRichText('<a href="mailto:hi@example.com">mail</a>').html).toMatch(
      /^<a href="mailto:hi@example.com"/,
    );
  });

  it("counts the text a reader sees, not the markup", () => {
    expect(sanitizeRichText("<p><strong>مرحبا</strong> &amp; hi</p>").textLength).toBe(10);
  });

  it("stores nothing for markup without text", () => {
    expect(sanitizeRichText("<p><br></p><p> </p>")).toEqual({ html: "", textLength: 0 });
  });
});
