export const PROJECT_TITLE_MAX_LENGTH = 200;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 5000;
export const PROJECT_MEMBER_LIMIT = 50;

export const DOCUMENT_MAX_BYTES = 8 * 1024 * 1024;
export const IMAGE_MAX_BYTES = 3 * 1024 * 1024;

/** What the document pickers offer; the API reads the real type from the bytes. */
export const DOCUMENT_ACCEPT = [
  ".pdf",
  ".txt",
  ".md",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".zip",
] as const;
export const IMAGE_ACCEPT = ["image/jpeg", "image/png", "image/webp"] as const;

export const PROJECT_STATUSES = ["planning", "active", "review", "completed"] as const;
