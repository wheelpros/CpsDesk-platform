import type { CreateInquiry, InquiryDetail } from "@cpsdesk/contracts";
import type { InquiryFormValues, QuestionValues } from "./inquiry-form-schema";

export const blankQuestion = (type: QuestionValues["type"] = "text"): QuestionValues => ({
  questionId: null,
  type,
  prompt: "",
  required: false,
  options: type === "checklist" ? ["", ""] : [],
  single: false,
});

/** A new inquiry: email required, phone optional, one question to start from, taking answers. */
export const emptyInquiry = (): InquiryFormValues => ({
  title: "",
  intro: "",
  slug: "",
  emailRule: "required",
  phoneRule: "optional",
  questions: [blankQuestion()],
  thankYou: "",
  ownerUserId: "",
  reference: "",
  closesOn: "",
  takingAnswers: true,
});

export const valuesOf = (inquiry: InquiryDetail): InquiryFormValues => ({
  title: inquiry.title,
  intro: inquiry.intro ?? "",
  slug: inquiry.slug,
  emailRule: inquiry.emailRule,
  phoneRule: inquiry.phoneRule,
  questions: inquiry.questions.map(({ id, ...question }) => ({ questionId: id, ...question })),
  thankYou: inquiry.thankYou ?? "",
  ownerUserId: inquiry.owner.id,
  reference: inquiry.reference ?? "",
  closesOn: inquiry.closesOn ?? "",
  takingAnswers: inquiry.status === "open",
});

/** What the API takes. Only a checklist keeps its options, each trimmed. */
export const inputOf = (values: InquiryFormValues): CreateInquiry => ({
  title: values.title.trim(),
  intro: values.intro.trim() || null,
  thankYou: values.thankYou.trim() || null,
  reference: values.reference.trim() || null,
  slug: values.slug.trim(),
  ownerUserId: values.ownerUserId,
  emailRule: values.emailRule,
  phoneRule: values.phoneRule,
  closesOn: values.closesOn || null,
  takingAnswers: values.takingAnswers,
  questions: values.questions.map(({ questionId, ...question }) => ({
    id: questionId,
    ...question,
    prompt: question.prompt.trim(),
    options: question.type === "checklist" ? question.options.map((option) => option.trim()) : [],
    single: question.type === "checklist" && question.single,
  })),
});
