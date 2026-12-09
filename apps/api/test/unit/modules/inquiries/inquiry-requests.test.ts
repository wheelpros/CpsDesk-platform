import { describe, expect, it } from "vitest";
import {
  createInquirySchema,
  inquiriesQuerySchema,
  inquirySlugSchema,
  leadStatusSchema,
  publicLeadSchema,
  updateInquirySchema,
  type CreateInquiry,
} from "@cpsdesk/contracts";

const OWNER = "00000000-0000-4000-8000-000000000001";

const inquiry = (input: Partial<Record<keyof CreateInquiry, unknown>> = {}) => ({
  title: "Free audit",
  intro: "",
  thankYou: "",
  reference: "",
  slug: "free-audit",
  ownerUserId: OWNER,
  emailRule: "required",
  phoneRule: "optional",
  closesOn: null,
  takingAnswers: true,
  questions: [
    { id: null, type: "text", prompt: "Company", required: true, options: [], single: false },
  ],
  ...input,
});

describe("an inquiry link", () => {
  it.each(["growth", "spring-offer-2027", "a1"])("takes %j", (slug) => {
    expect(inquirySlugSchema.safeParse(slug).success).toBe(true);
  });

  it.each(["Spring", "spring--offer", "-spring", "spring-", "spring offer", "x".repeat(61), ""])(
    "refuses %j",
    (slug) => {
      expect(inquirySlugSchema.safeParse(slug).success).toBe(false);
    },
  );
});

describe("saving an inquiry", () => {
  it("stores empty optional text as nothing", () => {
    expect(createInquirySchema.parse(inquiry())).toMatchObject({
      intro: null,
      thankYou: null,
      reference: null,
    });
  });

  it("asks for an email or a phone number", () => {
    const result = createInquirySchema.safeParse(inquiry({ emailRule: "off", phoneRule: "off" }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["phoneRule"]);
    expect(
      updateInquirySchema.safeParse({
        ...inquiry({ emailRule: "off", phoneRule: "off" }),
        version: 1,
      }).success,
    ).toBe(false);
  });

  it("needs a question, and options only on a checklist", () => {
    expect(createInquirySchema.safeParse(inquiry({ questions: [] })).success).toBe(false);
    const checklist = { id: null, type: "checklist", prompt: "Goal", required: true, single: true };
    expect(
      createInquirySchema.safeParse(inquiry({ questions: [{ ...checklist, options: [] }] }))
        .success,
    ).toBe(false);
    expect(
      createInquirySchema.safeParse(
        inquiry({ questions: [{ ...checklist, options: ["Sales", "Sales"] }] }),
      ).success,
    ).toBe(false);
    const text = createInquirySchema.parse(
      inquiry({ questions: [{ ...checklist, type: "text", options: ["Left over"] }] }),
    );
    expect(text.questions[0]).toMatchObject({ options: [], single: false });
  });

  it("takes a closing day as a date only", () => {
    expect(createInquirySchema.safeParse(inquiry({ closesOn: "2027-01-31" })).success).toBe(true);
    expect(
      createInquirySchema.safeParse(inquiry({ closesOn: "2027-01-31T10:00:00Z" })).success,
    ).toBe(false);
  });
});

describe("filters", () => {
  it("drop a malformed value instead of failing", () => {
    expect(inquiriesQuerySchema.parse({ page: "x", status: "maybe", owner: "1" })).toEqual({
      page: 1,
    });
  });
});

describe("a lead's status", () => {
  it("can't be set to client directly", () => {
    expect(leadStatusSchema.safeParse({ status: "client" }).success).toBe(false);
    expect(leadStatusSchema.safeParse({ status: "contacted" }).success).toBe(true);
  });
});

describe("a visitor's answers", () => {
  it("default the contact fields and the hidden field to empty", () => {
    expect(publicLeadSchema.parse({ name: " Karim ", answers: {}, startedAt: 1 })).toEqual({
      name: "Karim",
      email: "",
      phone: "",
      answers: {},
      website: "",
      startedAt: 1,
    });
  });

  it("refuse an answer that is not text or a list of choices", () => {
    const answers = { "00000000-0000-4000-8000-000000000002": 4 };
    expect(publicLeadSchema.safeParse({ name: "Karim", answers, startedAt: 1 }).success).toBe(
      false,
    );
  });
});
