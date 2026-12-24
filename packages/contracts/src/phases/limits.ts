export const PHASE_TITLE_MAX_LENGTH = 200;
export const PHASE_LINK_MAX_LENGTH = 500;
/** Counted in the description's text, not its markup. */
export const PHASE_DESCRIPTION_TEXT_MAX_LENGTH = 2000;
/** The stored HTML's ceiling, so markup can't be used to smuggle a huge body in. */
export const PHASE_DESCRIPTION_HTML_MAX_LENGTH = 20000;
export const PHASE_NOTES_MAX_LENGTH = 5000;
export const WORK_NOTE_MAX_LENGTH = 2000;
export const PHASE_TEAMMATE_LIMIT = 30;

/** Each of a phase's file lists: documents and pictures, for the team and for the client. */
export const PHASE_FILE_LIMIT = 5;
export const PHASE_FILE_KINDS = ["team", "client", "gallery", "client_images"] as const;

export const PHASE_PRIORITIES = ["low", "medium", "high"] as const;
export const ASSIGNMENT_STATUSES = ["todo", "in_progress", "done"] as const;
