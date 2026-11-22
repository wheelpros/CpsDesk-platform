import { describe, expect, it } from "vitest";
import { updateClientDetailsSchema, websiteSchema, whatsappSchema } from "@cpsdesk/contracts";

describe("a website", () => {
  it.each([
    ["example.com", "https://example.com"],
    ["http://example.com/a", "http://example.com/a"],
    ["  ", null],
  ])("reads %j as %j", (input, stored) => {
    expect(websiteSchema.parse(input)).toBe(stored);
  });

  it.each(["javascript:alert(1)", "ftp://example.com", "not a site"])("refuses %j", (input) => {
    expect(websiteSchema.safeParse(input).success).toBe(false);
  });
});

describe("a WhatsApp number", () => {
  it("needs the country code, and allows spaces and dashes", () => {
    expect(whatsappSchema.parse("+44 7700-900 000")).toBe("+44 7700-900 000");
    expect(whatsappSchema.safeParse("07700 900000").success).toBe(false);
    expect(whatsappSchema.parse("")).toBeNull();
  });
});

describe("client details", () => {
  it("trim the company name and require one", () => {
    const base = { phone: "", whatsapp: "", website: "", description: "" };
    expect(updateClientDetailsSchema.parse({ ...base, company: "  Acme  " }).company).toBe("Acme");
    expect(updateClientDetailsSchema.safeParse({ ...base, company: "   " }).success).toBe(false);
  });
});
