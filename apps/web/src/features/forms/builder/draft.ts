import type { CreateForm, FormDetail, FormQuestionType } from "@cpsdesk/contracts";

/* The form being built, and every change to it as a pure function. */

export interface DraftQuestion {
  /** Names the question on this page; `id` is null until it has been saved once. */
  key: string;
  id: string | null;
  type: FormQuestionType;
  prompt: string;
  required: boolean;
  options: string[];
  single: boolean;
}

export interface DraftSection {
  key: string;
  title: string;
  questions: DraftQuestion[];
}

export interface FormDraft {
  clientId: string | null;
  title: string;
  description: string;
  /** One section, whatever its title, is a simple form. */
  sections: DraftSection[];
}

const newKey = () => `k${Math.random().toString(36).slice(2)}`;

/** A checklist opens with room for two options. */
const withOptions = (type: FormQuestionType, options: string[]) =>
  type === "checklist" && !options.length ? ["", ""] : options;

export function newQuestion(type: FormQuestionType): DraftQuestion {
  return {
    key: newKey(),
    id: null,
    type,
    prompt: "",
    required: true,
    options: withOptions(type, []),
    single: false,
  };
}

const newSection = (title = ""): DraftSection => ({ key: newKey(), title, questions: [] });

export const blankDraft = (): FormDraft => ({
  clientId: null,
  title: "",
  description: "",
  sections: [newSection()],
});

export function draftOf(form: FormDetail): FormDraft {
  return {
    clientId: form.client.id,
    title: form.title,
    description: form.description ?? "",
    sections: form.sections.map((section) => ({
      key: newKey(),
      title: section.title ?? "",
      questions: section.questions.map((question) => ({ ...question, key: newKey() })),
    })),
  };
}

/** The same questions for another client, as new ones. */
export function copyOf(form: FormDetail): FormDraft {
  const draft = draftOf(form);
  return {
    ...draft,
    clientId: null,
    sections: mapQuestions(draft.sections, (question) => ({ ...question, id: null })),
  };
}

export const questionsOf = (draft: FormDraft) =>
  draft.sections.flatMap((section) => section.questions);

export const isSectioned = (draft: FormDraft) => draft.sections.length > 1;

/** What the API is sent. Options nobody filled in are left out. */
export function toInput(draft: FormDraft): Omit<CreateForm, "clientId"> {
  const sectioned = isSectioned(draft);
  return {
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    sections: draft.sections.map((section) => ({
      title: sectioned ? section.title.trim() : null,
      questions: section.questions.map(({ key: _key, ...question }) => ({
        ...question,
        prompt: question.prompt.trim(),
        options: question.options.map((option) => option.trim()).filter(Boolean),
      })),
    })),
  };
}

function mapQuestions(
  sections: readonly DraftSection[],
  change: (question: DraftQuestion) => DraftQuestion,
): DraftSection[] {
  return sections.map((section) => ({ ...section, questions: section.questions.map(change) }));
}

function inSection(
  draft: FormDraft,
  holds: (section: DraftSection) => boolean,
  change: (questions: DraftQuestion[]) => DraftQuestion[],
): FormDraft {
  return {
    ...draft,
    sections: draft.sections.map((section) =>
      holds(section) ? { ...section, questions: change(section.questions) } : section,
    ),
  };
}

const has = (key: string) => (section: DraftSection) =>
  section.questions.some((question) => question.key === key);

export const sectionOf = (draft: FormDraft, questionKey: string) =>
  draft.sections.find(has(questionKey));

function moved<T extends { key: string }>(items: readonly T[], key: string, by: 1 | -1): T[] {
  const from = items.findIndex((item) => item.key === key);
  const to = from + by;
  if (from < 0 || to < 0 || to >= items.length) return [...items];
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function addQuestion(
  draft: FormDraft,
  sectionKey: string,
  index: number,
  question: DraftQuestion,
): FormDraft {
  return inSection(
    draft,
    (section) => section.key === sectionKey,
    (questions) => questions.toSpliced(index, 0, question),
  );
}

export function changeQuestion(
  draft: FormDraft,
  key: string,
  change: Partial<Omit<DraftQuestion, "key" | "id">>,
): FormDraft {
  const sections = mapQuestions(draft.sections, (question) => {
    if (question.key !== key) return question;
    const next = { ...question, ...change };
    return { ...next, options: withOptions(next.type, next.options) };
  });
  return { ...draft, sections };
}

export const moveQuestion = (draft: FormDraft, key: string, by: 1 | -1): FormDraft =>
  inSection(draft, has(key), (questions) => moved(questions, key, by));

export const removeQuestion = (draft: FormDraft, key: string): FormDraft =>
  inSection(draft, has(key), (questions) => questions.filter((question) => question.key !== key));

/** A copy right after the original, named by the caller so it can be opened. */
export function duplicateQuestion(draft: FormDraft, key: string, copyKey: string): FormDraft {
  return inSection(draft, has(key), (questions) =>
    questions.flatMap((question) =>
      question.key === key ? [question, { ...question, key: copyKey, id: null }] : [question],
    ),
  );
}

export const keyForCopy = newKey;

export function moveToSection(draft: FormDraft, key: string, sectionKey: string): FormDraft {
  const question = questionsOf(draft).find((item) => item.key === key);
  if (!question) return draft;
  return inSection(
    removeQuestion(draft, key),
    (section) => section.key === sectionKey,
    (questions) => [...questions, question],
  );
}

/** Adds a section at the end. The first split also names what was the whole form. */
export function addSection(draft: FormDraft, firstTitle: string): FormDraft {
  const named = isSectioned(draft)
    ? draft.sections
    : draft.sections.map((section) => ({ ...section, title: section.title || firstTitle }));
  return { ...draft, sections: [...named, newSection()] };
}

export function renameSection(draft: FormDraft, key: string, title: string): FormDraft {
  const sections = draft.sections.map((section) =>
    section.key === key ? { ...section, title } : section,
  );
  return { ...draft, sections };
}

export const moveSection = (draft: FormDraft, key: string, by: 1 | -1): FormDraft => ({
  ...draft,
  sections: moved(draft.sections, key, by),
});

/** Deletes a section. Its questions go with it, or to the end of the one before (or start of the next). */
export function removeSection(draft: FormDraft, key: string, keepQuestions: boolean): FormDraft {
  const at = draft.sections.findIndex((section) => section.key === key);
  const removed = draft.sections[at];
  if (!removed || !isSectioned(draft)) return draft;
  const heir = draft.sections[at === 0 ? 1 : at - 1]!;
  const kept = keepQuestions ? removed.questions : [];
  const merged = at === 0 ? [...kept, ...heir.questions] : [...heir.questions, ...kept];
  return {
    ...draft,
    sections: draft.sections
      .filter((section) => section !== removed)
      .map((section) => (section === heir ? { ...section, questions: merged } : section)),
  };
}
