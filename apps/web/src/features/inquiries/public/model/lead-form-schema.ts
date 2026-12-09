import {
  emailSchema,
  INQUIRY_PARAGRAPH_MAX_LENGTH,
  INQUIRY_TEXT_MAX_LENGTH,
  LEAD_NAME_MAX_LENGTH,
  phoneSchema,
  type ContactRule,
  type InquiryQuestion,
} from "@cpsdesk/contracts";
import { z } from "zod";

const E = "inquiries.answer.errors";

/** What a visitor is asked: the parts of an inquiry the form is drawn from. */
export interface AskedForm {
  emailRule: ContactRule;
  phoneRule: ContactRule;
  questions: readonly InquiryQuestion[];
}

export type Answer = string | string[];

export interface LeadFormValues {
  name: string;
  email: string;
  phone: string;
  answers: Record<string, Answer>;
}

const contact = (rule: ContactRule, valid: (value: string) => boolean, invalid: string) =>
  z.string().superRefine((raw, context) => {
    const value = raw.trim();
    if (rule === "off" || (!value && rule === "optional")) return;
    const message = !value ? `${E}.required` : valid(value) ? null : invalid;
    if (message) context.addIssue({ code: "custom", message });
  });

const textAnswer = (question: InquiryQuestion) => {
  const max =
    question.type === "paragraph" ? INQUIRY_PARAGRAPH_MAX_LENGTH : INQUIRY_TEXT_MAX_LENGTH;
  const text = z.string().max(max, `${E}.tooLong`);
  return question.required ? text.trim().min(1, `${E}.required`) : text;
};

const choicesAnswer = (question: InquiryQuestion) => {
  const choices = z.array(z.string());
  return question.required ? choices.min(1, `${E}.pickOne`) : choices;
};

/**
 * The checks the server makes, run first in the visitor's browser so mistakes
 * show beside their fields. The server still decides.
 */
export const leadForm = (asked: AskedForm) =>
  z.object({
    name: z.string().trim().min(1, `${E}.required`).max(LEAD_NAME_MAX_LENGTH, `${E}.tooLong`),
    email: contact(asked.emailRule, (value) => emailSchema.safeParse(value).success, `${E}.email`),
    phone: contact(asked.phoneRule, (value) => phoneSchema.safeParse(value).success, `${E}.phone`),
    answers: z.object(
      Object.fromEntries(
        asked.questions.map((question) => [
          question.id,
          question.type === "checklist" ? choicesAnswer(question) : textAnswer(question),
        ]),
      ),
    ),
  });

/** An empty form: text questions start blank, checklists with nothing ticked. */
export const blankLead = (asked: AskedForm): LeadFormValues => ({
  name: "",
  email: "",
  phone: "",
  answers: Object.fromEntries(
    asked.questions.map((question) => [question.id, question.type === "checklist" ? [] : ""]),
  ),
});
