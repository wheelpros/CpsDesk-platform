import { describe, expect, it } from "vitest";
import { renderEmail, type EmailContent } from "../../../../src/core/mail/email-layout";

const content = (overrides: Partial<EmailContent> = {}): EmailContent => ({
  locale: "en",
  brand: { name: "Acme Agency", color: null },
  heading: "Reset your password",
  paragraphs: ["Someone asked to reset the password for your account."],
  action: { label: "Choose a new password", url: "https://acme.cpsdesk.test/reset-password#t=abc" },
  footnote: "This link works for 30 minutes.",
  ...overrides,
});

describe("renderEmail", () => {
  it("lays Arabic out right to left", () => {
    const { html } = renderEmail(content({ locale: "ar" }));
    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain("text-align:right");
  });

  it("escapes names typed by people", () => {
    const { html, text } = renderEmail(
      content({ brand: { name: '<img src=x onerror="alert(1)">', color: null } }),
    );
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(text).toContain('<img src=x onerror="alert(1)">');
  });

  it("paints the button in a readable shade of the agency colour", () => {
    const { html } = renderEmail(content({ brand: { name: "Acme", color: "#ffd400" } }));
    expect(html).toContain("background:#856e00;color:#ffffff");
  });

  it("gives the plain-text version the link itself", () => {
    const { text } = renderEmail(content());
    expect(text).toContain("Choose a new password: https://acme.cpsdesk.test/reset-password#t=abc");
  });
});
