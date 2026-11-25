import { isSectioned, questionsOf, type DraftQuestion, type FormDraft } from "../draft/draft";

export type BuilderStep = 1 | 2 | 3;

/** Something still to finish before the form can be sent. */
export interface Check {
  /** The field it belongs to; a field has one check at a time. */
  key: string;
  step: 1 | 2;
  /** Locale key under `forms.check`, with what it names. */
  message: string;
  values?: Record<string, string>;
  /** Where "Fix it" goes. */
  fieldId: string | null;
  sectionKey?: string;
  questionKey?: string;
}

/* The names of fields, shared by their checks and their element ids. */
export const fieldKey = {
  title: "title",
  client: "client",
  questions: "questions",
  section: (key: string) => `section-${key}`,
  sectionQuestions: (key: string) => `section-questions-${key}`,
  prompt: (key: string) => `prompt-${key}`,
  options: (key: string) => `options-${key}`,
};
export const fieldId = (key: string) => `form-${key}`;
export const optionId = (questionKey: string, index: number) =>
  `${fieldId(fieldKey.options(questionKey))}-${index}`;

/** The index of the first option that repeats one before it, or -1. */
export function repeatedOption(options: readonly string[]): number {
  const trimmed = options.map((option) => option.trim());
  return trimmed.findIndex((option, i) => Boolean(option) && trimmed.indexOf(option) !== i);
}

/** Everything left to do, in the order it is met on the page. */
export function checksOf(draft: FormDraft): Check[] {
  return [...detailChecks(draft), ...draft.sections.flatMap((_, i) => sectionChecks(draft, i))];
}

function detailChecks(draft: FormDraft): Check[] {
  const checks: Check[] = [];
  const add = (key: string, message: string) =>
    checks.push({ key, step: 1, message, fieldId: fieldId(key) });
  if (!draft.clientId) add(fieldKey.client, "client");
  if (!draft.title.trim()) add(fieldKey.title, "title");
  return checks;
}

function sectionChecks(draft: FormDraft, index: number): Check[] {
  const section = draft.sections[index]!;
  const place = { step: 2 as const, sectionKey: section.key };
  const checks: Check[] = [];
  if (!isSectioned(draft)) {
    if (!section.questions.length) {
      checks.push({ ...place, key: fieldKey.questions, message: "noQuestion", fieldId: null });
    }
  } else {
    const key = fieldKey.section(section.key);
    if (!section.title.trim()) {
      checks.push({ ...place, key, message: "sectionTitle", fieldId: fieldId(key) });
    }
    if (!section.questions.length) {
      const empty = fieldKey.sectionQuestions(section.key);
      checks.push({ ...place, key: empty, message: "sectionEmpty", fieldId: null });
    }
  }
  return [
    ...checks,
    ...section.questions.flatMap((question) =>
      questionChecks(question).map((check) => ({ ...check, ...place, questionKey: question.key })),
    ),
  ];
}

function questionChecks(
  question: DraftQuestion,
): Pick<Check, "key" | "message" | "values" | "fieldId">[] {
  const checks = [];
  const prompt = fieldKey.prompt(question.key);
  if (!question.prompt.trim()) {
    checks.push({ key: prompt, message: "prompt", fieldId: fieldId(prompt) });
  }
  const option = question.type === "checklist" ? optionCheck(question) : null;
  return option ? [...checks, option] : checks;
}

function optionCheck({ key, options }: DraftQuestion) {
  const field = fieldKey.options(key);
  if (!options.some((option) => option.trim())) {
    return { key: field, message: "noOption", fieldId: optionId(key, 0) };
  }
  const repeated = repeatedOption(options);
  if (repeated < 0) return null;
  return {
    key: field,
    message: "repeatedOption",
    values: { option: options[repeated]!.trim() },
    fieldId: optionId(key, repeated),
  };
}

/** How much of the form is ready, from 0 to 100: its details, its sections and each question. */
export function readiness(draft: FormDraft, checks: readonly Check[]): number {
  const questions = Math.max(1, questionsOf(draft).length);
  const parts = 2 + questions + (isSectioned(draft) ? draft.sections.length : 0);
  const unfinished = new Set(
    checks.map((check) => check.questionKey ?? (check.step === 2 ? check.sectionKey : check.key)),
  );
  return Math.max(0, Math.round((100 * (parts - unfinished.size)) / parts));
}
