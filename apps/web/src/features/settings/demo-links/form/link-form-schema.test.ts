import { createDemoLinkSchema } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { extendLinkForm, newLinkForm } from "./link-form-schema";

const filled = {
  visitorName: "Lina Haddad",
  company: "Haddad Studio",
  email: "lina@haddad.example",
  businessType: "marketing_agency",
  days: 7,
};
const problemWith = (values: object) =>
  newLinkForm.safeParse({ ...filled, ...values }).error?.issues[0]?.message;

describe("the new demo link form", () => {
  it("lets through what the API takes", () => {
    const parsed = newLinkForm.parse(filled);
    expect(createDemoLinkSchema.safeParse(parsed).success).toBe(true);
  });

  it("names what is missing", () => {
    expect(problemWith({ visitorName: " " })).toBe("settings.demoLinks.errors.visitorName");
    expect(problemWith({ company: "" })).toBe("settings.demoLinks.errors.company");
    expect(problemWith({ email: "lina" })).toBe("auth.emailInvalid");
    expect(problemWith({ businessType: undefined })).toBe("settings.demoLinks.errors.type");
  });

  it.each([Number.NaN, 0, 91, 2.5])("refuses %s days", (days) => {
    expect(problemWith({ days })).toBe("settings.demoLinks.errors.days");
    expect(extendLinkForm.safeParse({ days }).success).toBe(false);
  });
});
