import { QUESTION_OPTION_MAX_LENGTH, QUESTION_PROMPT_MAX_LENGTH } from "../shared/questions";

export const FORM_TITLE_MAX_LENGTH = 200;
export const FORM_DESCRIPTION_MAX_LENGTH = 2000;
export const FORM_NOTE_MAX_LENGTH = 1000;
export const FORM_SECTION_LIMIT = 30;
export const FORM_SECTION_TITLE_MAX_LENGTH = 150;
export const FORM_QUESTION_LIMIT = 100;
export const FORM_PROMPT_MAX_LENGTH = QUESTION_PROMPT_MAX_LENGTH;
export const FORM_OPTION_LIMIT = 50;
export const FORM_OPTION_MAX_LENGTH = QUESTION_OPTION_MAX_LENGTH;
export const FORM_TEXT_MAX_LENGTH = 1000;
export const FORM_PARAGRAPH_MAX_LENGTH = 10_000;
export const FORM_FILE_MAX_BYTES = 5 * 1024 * 1024;
/** The questions a card shows before "+ n more". */
export const FORM_CARD_QUESTIONS = 3;

/** In the order the staff page shows its sections. */
export const FORM_STATUSES = [
  "review",
  "with_client",
  "returned",
  "completed",
  "withdrawn",
] as const;
/** How staff can sort their list. "review" puts what needs them first, by status. */
export const FORM_SORTS = ["review", "newest", "oldest", "title"] as const;
export const FORM_QUESTION_TYPES = ["text", "paragraph", "file", "checklist"] as const;
/** What a client calls the two statuses they can see. */
export const CLIENT_FORM_STATUSES = ["waiting", "answered"] as const;
