import { describe, expect, it } from "vitest";
import { inquiryForm, type InquiryFormValues } from "./inquiry-form-schema";
import { blankQuestion, emptyInquiry, inputOf } from "./inquiry-values";

const OWNER = "00000000-0000-4000-8000-000000000001";
const rules = { today: "2026-12-08", savedClosesOn: "2026-11-30" };

const filled = (change: Partial<InquiryFormValues> = {}): InquiryFormValues => ({
  ...emptyInquiry(),
  title: "Free audit",
  slug: "free-audit",
  ownerUserId: OWNER,
  questions: [{ ...blankQuestion(), prompt: "Company" }],
  ...change,
});

/** The message key of each failed field, by path. */
const errorsOf = (values: InquiryFormValues) => {
  const result = inquiryForm(rules).safeParse(values);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
};

describe("inquiryForm", () => {
  it("takes a complete inquiry", () => {
    expect(errorsOf(filled())).toEqual({});
  });

  it("needs a title, a valid link, an owner and a question", () => {
    expect(
      errorsOf(filled({ title: " ", slug: "Bad Link", ownerUserId: "", questions: [] })),
    ).toEqual({
      title: "inquiries.builder.errors.title",
      slug: "inquiries.builder.errors.slug",
      ownerUserId: "inquiries.builder.errors.owner",
      questions: "inquiries.builder.errors.questionNeeded",
    });
  });

  it("asks for an email or a phone number at least", () => {
    expect(errorsOf(filled({ emailRule: "off", phoneRule: "off" }))).toEqual({
      phoneRule: "inquiries.builder.errors.contact",
    });
  });

  it("says so even while another field still needs fixing", () => {
    expect(errorsOf(filled({ title: "", emailRule: "off", phoneRule: "off" }))).toEqual({
      title: "inquiries.builder.errors.title",
      phoneRule: "inquiries.builder.errors.contact",
    });
  });

  it("needs a prompt per question and filled, different options per checklist", () => {
    const checklist = (options: string[]) => ({
      ...blankQuestion("checklist"),
      prompt: "Goal",
      options,
    });
    expect(errorsOf(filled({ questions: [{ ...blankQuestion(), prompt: "" }] }))).toEqual({
      "questions.0.prompt": "inquiries.builder.errors.prompt",
    });
    expect(errorsOf(filled({ questions: [checklist(["Sales", " "])] }))).toEqual({
      "questions.0.options": "inquiries.builder.errors.optionEmpty",
    });
    expect(errorsOf(filled({ questions: [checklist(["Sales", "Sales "])] }))).toEqual({
      "questions.0.options": "inquiries.builder.errors.optionTwice",
    });
    expect(errorsOf(filled({ questions: [checklist([])] }))).toEqual({
      "questions.0.options": "inquiries.builder.errors.optionNeeded",
    });
  });

  it("refuses a new closing day in the past but keeps a saved one", () => {
    expect(errorsOf(filled({ closesOn: "2026-12-01" }))).toEqual({
      closesOn: "inquiries.builder.errors.closesInThePast",
    });
    expect(errorsOf(filled({ closesOn: "2026-11-30" }))).toEqual({});
    expect(errorsOf(filled({ closesOn: "2026-12-08" }))).toEqual({});
  });
});

describe("inputOf", () => {
  it("trims the words, empties to null and keeps options only on checklists", () => {
    const input = inputOf(
      filled({
        title: " Free audit ",
        intro: "  ",
        reference: " WEB-1 ",
        questions: [
          { ...blankQuestion(), prompt: " Company ", options: ["left over"], single: true },
          {
            ...blankQuestion("checklist"),
            prompt: "Goal",
            options: [" Sales ", "Brand"],
            single: true,
          },
        ],
      }),
    );
    expect(input).toMatchObject({
      title: "Free audit",
      intro: null,
      reference: "WEB-1",
      closesOn: null,
    });
    expect(input.questions).toEqual([
      { id: null, type: "text", prompt: "Company", required: false, options: [], single: false },
      {
        id: null,
        type: "checklist",
        prompt: "Goal",
        required: false,
        options: ["Sales", "Brand"],
        single: true,
      },
    ]);
  });
});
