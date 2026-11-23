export const PROJECT_TITLE_MAX_LENGTH = 200;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 5000;
export const PROJECT_MEMBER_LIMIT = 50;

export const PHASE_TITLE_MAX_LENGTH = 200;
export const PHASE_LINK_MAX_LENGTH = 500;
/** Counted in the description's text, not its markup. */
export const PHASE_DESCRIPTION_TEXT_MAX_LENGTH = 2000;
/** The stored HTML's ceiling, so markup can't be used to smuggle a huge body in. */
export const PHASE_DESCRIPTION_HTML_MAX_LENGTH = 20000;
export const PHASE_NOTES_MAX_LENGTH = 5000;
export const WORK_NOTE_MAX_LENGTH = 2000;
export const PHASE_TEAMMATE_LIMIT = 30;

/** Each of a phase's file lists: the team's documents, the client's documents and the gallery. */
export const PHASE_FILE_LIMIT = 5;
export const DOCUMENT_MAX_BYTES = 8 * 1024 * 1024;
export const IMAGE_MAX_BYTES = 3 * 1024 * 1024;

/** What the document pickers offer; the API reads the real type from the bytes. */
export const DOCUMENT_ACCEPT = [".pdf", ".txt", ".md", ".doc", ".docx", ".xls", ".xlsx"] as const;
export const IMAGE_ACCEPT = ["image/jpeg", "image/png", "image/webp"] as const;

export const PROJECT_STATUSES = ["planning", "active", "review", "completed"] as const;
export const PHASE_PRIORITIES = ["low", "medium", "high"] as const;
export const ASSIGNMENT_STATUSES = ["todo", "in_progress", "done"] as const;
