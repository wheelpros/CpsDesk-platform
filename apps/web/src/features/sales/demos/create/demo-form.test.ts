import { createDemoSchema } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { demoForm, extendForm } from "./demo-form";

const filled = {
  visitorName: "Lina Haddad",
  company: "Haddad Studio",
  email: "lina@haddad.example",
  industry: "restaurants",
  days: 7,
};
const problemWith = (values: object) =>
  demoForm.safeParse({ ...filled, ...values }).error?.issues[0]?.message;

describe("the form for a new demo", () => {
  it("lets through what the API takes", () => {
    const parsed = demoForm.parse(filled);
    expect(createDemoSchema.safeParse(parsed).success).toBe(true);
  });

  it("names what is missing", () => {
    expect(problemWith({ visitorName: " " })).toBe("sales.demos.errors.visitorName");
    expect(problemWith({ company: "" })).toBe("sales.demos.errors.company");
    expect(problemWith({ email: " " })).toBe("sales.demos.errors.email");
    expect(problemWith({ email: "lina" })).toBe("auth.emailInvalid");
    expect(problemWith({ industry: undefined })).toBe("sales.demos.errors.industry");
  });

  it.each([Number.NaN, 0, 91, 2.5])("refuses %s days", (days) => {
    expect(problemWith({ days })).toBe("sales.demos.errors.days");
    expect(extendForm.safeParse({ days }).success).toBe(false);
  });
});
