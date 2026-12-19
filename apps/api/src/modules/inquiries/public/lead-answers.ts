import { BadRequestException } from "@nestjs/common";
import {
  emailSchema,
  INQUIRY_PARAGRAPH_MAX_LENGTH,
  INQUIRY_TEXT_MAX_LENGTH,
  phoneSchema,
  type ContactRule,
  type InquiryQuestion,
  type PublicLead,
} from "@cpsdesk/contracts";

/* Checking a visitor's answers against the inquiry they answered. Pure, so it is unit-tested. */

export interface AskedInquiry {
  emailRule: ContactRule;
  phoneRule: ContactRule;
  questions: InquiryQuestion[];
}

export interface LeadAnswerRow {
  position: number;
  questionId: string;
  prompt: string;
  text: string | null;
  choices: string[] | null;
}

export interface CheckedLead {
  name: string;
  email: string | null;
  phone: string | null;
  answers: LeadAnswerRow[];
}

type Answer = PublicLead["answers"][string];

const refuse = (field: string, message: string) => new BadRequestException(`${field}: ${message}`);

export function checkLead(
  inquiry: AskedInquiry,
  lead: Required<Pick<PublicLead, "name" | "email" | "phone" | "answers">>,
): CheckedLead {
  const known = new Set(inquiry.questions.map((question) => question.id));
  const stray = Object.keys(lead.answers).find((id) => !known.has(id));
  if (stray) throw refuse(`answers.${stray}`, "unknown question");
  return {
    name: lead.name.trim(),
    email: contact("email", inquiry.emailRule, lead.email, (value) => emailSchema.safeParse(value)),
    phone: contact("phone", inquiry.phoneRule, lead.phone, (value) => phoneSchema.safeParse(value)),
    answers: inquiry.questions.flatMap((question, position) => {
      const answer = answerTo(question, lead.answers[question.id]);
      return answer
        ? [{ position, questionId: question.id, prompt: question.prompt, ...answer }]
        : [];
    }),
  };
}

type Parse = (value: string) => { success: boolean; data?: string | null };

/** An "off" field is never stored, whatever was sent. */
function contact(field: string, rule: ContactRule, raw: string, parse: Parse): string | null {
  const value = raw.trim();
  if (rule === "off") return null;
  if (!value) {
    if (rule === "required") throw refuse(field, "required");
    return null;
  }
  const parsed = parse(value);
  if (!parsed.success) throw refuse(field, "invalid");
  return parsed.data ?? null;
}

/** Null for a skipped optional question. */
function answerTo(question: InquiryQuestion, answer: Answer | undefined) {
  const field = `answers.${question.id}`;
  if (question.type === "checklist") return choicesFor(question, field, answer);
  if (Array.isArray(answer)) throw refuse(field, "expected text");
  const text = (answer ?? "").trim();
  const max =
    question.type === "paragraph" ? INQUIRY_PARAGRAPH_MAX_LENGTH : INQUIRY_TEXT_MAX_LENGTH;
  if (text.length > max) throw refuse(field, "too long");
  if (!text) {
    if (question.required) throw refuse(field, "required");
    return null;
  }
  return { text, choices: null };
}

function choicesFor(question: InquiryQuestion, field: string, answer: Answer | undefined) {
  if (typeof answer === "string") throw refuse(field, "expected choices");
  const picked = new Set(answer ?? []);
  if ([...picked].some((choice) => !question.options.includes(choice))) {
    throw refuse(field, "unknown choice");
  }
  const choices = question.options.filter((option) => picked.has(option));
  if (question.single && choices.length > 1) throw refuse(field, "choose one");
  if (!choices.length) {
    if (question.required) throw refuse(field, "required");
    return null;
  }
  return { text: null, choices };
}
