import type { CreateForm, FormDetail, FormQuestionType } from "@cpsdesk/contracts";

/* The form being built. Every change to it is in draft-edits.ts. */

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

export const newKey = () => `k${Math.random().toString(36).slice(2)}`;

/** A checklist opens with room for two options. */
export const withOptions = (type: FormQuestionType, options: string[]) =>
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

export const newSection = (title = ""): DraftSection => ({ key: newKey(), title, questions: [] });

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

export function mapQuestions(
  sections: readonly DraftSection[],
  change: (question: DraftQuestion) => DraftQuestion,
): DraftSection[] {
  return sections.map((section) => ({ ...section, questions: section.questions.map(change) }));
}
