import { describe, expect, it } from "vitest";
import type { InquiryQuestion } from "@cpsdesk/contracts";
import {
  checkLead,
  type AskedInquiry,
} from "../../../../src/modules/inquiries/public/lead-answers";

const COMPANY = "00000000-0000-4000-8000-000000000001";
const GOAL = "00000000-0000-4000-8000-000000000002";
const NOTES = "00000000-0000-4000-8000-000000000003";

const question = (id: string, input: Partial<InquiryQuestion>): InquiryQuestion => ({
  id,
  type: "text",
  prompt: "Company",
  required: false,
  options: [],
  single: false,
  ...input,
});

const inquiry = (input: Partial<AskedInquiry> = {}): AskedInquiry => ({
  emailRule: "required",
  phoneRule: "optional",
  questions: [
    question(COMPANY, { required: true }),
    question(GOAL, {
      type: "checklist",
      prompt: "Goal",
      options: ["Sales", "Brand", "Hiring"],
    }),
    question(NOTES, { type: "paragraph", prompt: "Notes" }),
  ],
  ...input,
});

const lead = (input: object = {}) => ({
  name: "Sam Lee",
  email: "sam@example.com",
  phone: "",
  website: "",
  startedAt: 0,
  answers: { [COMPANY]: "Northwind" },
  ...input,
});

const refusal = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return (error as Error).message;
  }
  return null;
};

describe("checkLead", () => {
  it("keeps the answers given, in the inquiry's order, with each prompt", () => {
    const checked = checkLead(
      inquiry(),
      lead({ answers: { [GOAL]: ["Hiring", "Sales"], [COMPANY]: "  Northwind " } }),
    );
    expect(checked).toEqual({
      name: "Sam Lee",
      email: "sam@example.com",
      phone: null,
      answers: [
        { position: 0, questionId: COMPANY, prompt: "Company", text: "Northwind", choices: null },
        { position: 1, questionId: GOAL, prompt: "Goal", text: null, choices: ["Sales", "Hiring"] },
      ],
    });
  });

  it("refuses an answer to a question the inquiry doesn't ask", () => {
    const stray = "00000000-0000-4000-8000-000000000009";
    expect(refusal(() => checkLead(inquiry(), lead({ answers: { [stray]: "x" } })))).toBe(
      `answers.${stray}: unknown question`,
    );
  });

  it("follows the contact rules: required, optional and off", () => {
    expect(refusal(() => checkLead(inquiry(), lead({ email: " " })))).toBe("email: required");
    expect(refusal(() => checkLead(inquiry(), lead({ email: "not-an-email" })))).toBe(
      "email: invalid",
    );
    expect(refusal(() => checkLead(inquiry(), lead({ phone: "call me" })))).toBe("phone: invalid");
    const off = checkLead(inquiry({ emailRule: "off" }), lead({ email: "sam@example.com" }));
    expect(off.email).toBeNull();
  });

  it("refuses a missing required answer and over-long text", () => {
    expect(refusal(() => checkLead(inquiry(), lead({ answers: {} })))).toBe(
      `answers.${COMPANY}: required`,
    );
    const long = { [COMPANY]: "x".repeat(201) };
    expect(refusal(() => checkLead(inquiry(), lead({ answers: long })))).toBe(
      `answers.${COMPANY}: too long`,
    );
  });

  it("refuses the wrong kind of answer", () => {
    expect(refusal(() => checkLead(inquiry(), lead({ answers: { [COMPANY]: ["a"] } })))).toBe(
      `answers.${COMPANY}: expected text`,
    );
    const goal = { [COMPANY]: "Northwind", [GOAL]: "Sales" };
    expect(refusal(() => checkLead(inquiry(), lead({ answers: goal })))).toBe(
      `answers.${GOAL}: expected choices`,
    );
  });

  it("only takes the checklist's own choices, and one where it allows one", () => {
    const unknown = { [COMPANY]: "Northwind", [GOAL]: ["Sales", "Other"] };
    expect(refusal(() => checkLead(inquiry(), lead({ answers: unknown })))).toBe(
      `answers.${GOAL}: unknown choice`,
    );
    const single = inquiry({
      questions: [question(GOAL, { type: "checklist", options: ["A", "B"], single: true })],
    });
    expect(refusal(() => checkLead(single, lead({ answers: { [GOAL]: ["A", "B"] } })))).toBe(
      `answers.${GOAL}: choose one`,
    );
  });
});
