import { describe, expect, it } from "vitest";
import type { InquiryQuestion } from "@cpsdesk/contracts";
import { blankLead, leadForm, type AskedForm, type LeadFormValues } from "./lead-form-schema";

const COMPANY = "00000000-0000-4000-8000-000000000001";
const GOALS = "00000000-0000-4000-8000-000000000002";

const question = (change: Partial<InquiryQuestion>): InquiryQuestion => ({
  id: COMPANY,
  type: "text",
  prompt: "Company",
  required: false,
  options: [],
  single: false,
  ...change,
});

const asked: AskedForm = {
  emailRule: "required",
  phoneRule: "optional",
  questions: [
    question({ required: true }),
    question({ id: GOALS, type: "checklist", options: ["Sales", "Brand"], required: true }),
  ],
};

const errorsOf = (values: LeadFormValues, form: AskedForm = asked) => {
  const result = leadForm(form).safeParse(values);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
};

const filled = (change: Partial<LeadFormValues> = {}): LeadFormValues => ({
  name: "Mona",
  email: "mona@example.com",
  phone: "",
  answers: { [COMPANY]: "Acme", [GOALS]: ["Sales"] },
  ...change,
});

describe("leadForm", () => {
  it("takes a complete answer", () => {
    expect(errorsOf(filled())).toEqual({});
  });

  it("asks for the name, the required email and every required answer", () => {
    expect(errorsOf({ ...blankLead(asked), name: " " })).toEqual({
      name: "inquiries.answer.errors.required",
      email: "inquiries.answer.errors.required",
      [`answers.${COMPANY}`]: "inquiries.answer.errors.required",
      [`answers.${GOALS}`]: "inquiries.answer.errors.pickOne",
    });
  });

  it("checks an email or phone only when it is given", () => {
    expect(errorsOf(filled({ email: "mona@", phone: "call me" }))).toEqual({
      email: "inquiries.answer.errors.email",
      phone: "inquiries.answer.errors.phone",
    });
    expect(errorsOf(filled({ phone: "+44 20 7946 0000" }))).toEqual({});
  });

  it("ignores a contact field the inquiry leaves out", () => {
    expect(errorsOf(filled({ email: "" }), { ...asked, emailRule: "off" })).toEqual({});
  });
});
