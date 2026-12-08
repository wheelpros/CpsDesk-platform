export const INQUIRY_TITLE_MAX_LENGTH = 200;
export const INQUIRY_INTRO_MAX_LENGTH = 2000;
export const INQUIRY_THANK_YOU_MAX_LENGTH = 1000;
export const INQUIRY_REFERENCE_MAX_LENGTH = 60;
export const INQUIRY_SLUG_MAX_LENGTH = 60;
/** Lowercase words joined by single hyphens: what goes after /i/ in the link. */
export const INQUIRY_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const INQUIRY_QUESTION_LIMIT = 30;
export const INQUIRY_OPTION_LIMIT = 20;
export const INQUIRY_TEXT_MAX_LENGTH = 200;
export const INQUIRY_PARAGRAPH_MAX_LENGTH = 2000;
export const LEAD_NAME_MAX_LENGTH = 120;
export const LEAD_NOTE_MAX_LENGTH = 2000;
/** A person takes longer than this to fill the form in; a script usually doesn't. */
export const INQUIRY_MIN_FILL_MS = 3000;

export const INQUIRY_STATUSES = ["open", "closed"] as const;
export const CONTACT_RULES = ["required", "optional", "off"] as const;
export const INQUIRY_QUESTION_TYPES = ["text", "paragraph", "checklist"] as const;
/** In the order a lead moves through them. */
export const LEAD_STATUSES = ["new", "contacted", "client", "archived"] as const;
/** "client" is reached only by making the lead a client. */
export const SETTABLE_LEAD_STATUSES = ["new", "contacted", "archived"] as const;
export const LEAD_SOURCES = ["web", "ai"] as const;
