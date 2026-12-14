export const CONTENT_TITLE_MAX_LENGTH = 200;
export const CONTENT_LINK_MAX_LENGTH = 500;
export const CONTENT_PLATFORM_MAX_LENGTH = 60;
/** Counted in the caption's text, not its markup. */
export const CONTENT_CAPTION_TEXT_MAX_LENGTH = 5000;
/** The stored HTML's ceiling, so markup can't be used to smuggle a huge body in. */
export const CONTENT_CAPTION_HTML_MAX_LENGTH = 30000;
export const CONTENT_NOTES_MAX_LENGTH = 5000;
export const CONTENT_WORK_NOTE_MAX_LENGTH = 2000;
export const CONTENT_APPROVAL_TEXT_MAX_LENGTH = 2000;
export const CONTENT_TEAMMATE_LIMIT = 30;
/** Images per post; the first is the cover. */
export const CONTENT_IMAGE_LIMIT = 4;
/** Team images, team files and client files, each. */
export const CONTENT_FILE_LIMIT = 4;
/** Before re-encoding. */
export const CONTENT_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export const CONTENT_TYPES = [
  "social",
  "videos",
  "articles",
  "campaign",
  "photos",
  "events",
  "reports",
  "design",
  "training",
  "newsletter",
] as const;
export const CONTENT_SHAPES = ["square", "portrait", "story", "landscape"] as const;
export const CONTENT_PRIORITIES = ["low", "medium", "high"] as const;
export const CONTENT_ESTIMATE_MAX_MINUTES = 2147483647;
export const CONTENT_WORK_STATUSES = ["todo", "in_progress", "done"] as const;
/** Where a post stands: being written, waiting for its client, set for later, or out. */
export const CONTENT_STAGES = ["draft", "awaiting", "scheduled", "live"] as const;
export const CONTENT_APPROVAL_STATES = [
  "pending",
  "approved",
  "changes_requested",
  "edited",
] as const;
export const CONTENT_FILE_KINDS = ["image", "team", "team_image", "client"] as const;
/** The kinds stored as re-encoded pictures rather than documents. */
export const CONTENT_IMAGE_KINDS = ["image", "team_image"] as const;
export const CONTENT_SORTS = ["newest", "oldest", "date", "title"] as const;
