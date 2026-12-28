import type { DemoLink } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { demoLinkEmail } from "../../../../src/modules/sales/demos/email/demo-link.email";

const link: DemoLink = {
  id: "0b7e5a52-9a0c-4d0e-9a56-0d5a8f6f1c11",
  visitorName: "Lina Haddad",
  company: "Haddad <Studio>",
  businessType: "creative_studio",
  state: "not_opened",
  days: 7,
  endsAt: "2027-01-10T22:30:00.000Z",
  lastUsedAt: null,
  createdAt: "2026-12-27T22:30:00.000Z",
  canExtend: true,
};
const url = "https://demo.cpsdesk.test/try/a-code";
const letter = (change: Partial<DemoLink> = {}, timeZone = "Europe/London") =>
  demoLinkEmail({
    brand: { name: "CpsDesk Sales", color: null },
    to: "lina@haddad.example",
    link: { ...link, ...change },
    url,
    timeZone,
  });

describe("the email with a demo link", () => {
  it("greets the visitor, with the link and how long it lasts", () => {
    const { to, fromName, text } = letter();
    expect([to, fromName]).toEqual(["lina@haddad.example", "CpsDesk Sales"]);
    expect(text).toContain("Hello Lina Haddad,");
    expect(text).toContain(`Open my demo: ${url}`);
    expect(text).toContain("7 days");
    expect(letter({ days: 1 }).text).toContain("1 day from");
  });

  it("gives the last day to open it where the desk is", () => {
    expect(letter().text).toContain("Open it by 10 January 2027.");
    expect(letter({}, "Asia/Riyadh").text).toContain("Open it by 11 January 2027.");
  });

  it("says when an opened demo ends", () => {
    const { text } = letter({ state: "active" });
    expect(text).toContain("It stays open until 10 January 2027.");
    expect(text).not.toMatch(/Open it by|first open/);
  });

  it("shows what was typed as text, never as markup", () => {
    expect(letter().html).toContain("Haddad &lt;Studio&gt;");
    expect(letter().html).not.toContain("<Studio>");
  });
});
