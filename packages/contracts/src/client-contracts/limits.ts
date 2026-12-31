export const CONTRACT_TITLE_MAX_LENGTH = 200;
export const CONTRACT_TEXT_MAX_LENGTH = 10_000;
/** Price, revision rounds, applicable law and courts: one line each. */
export const CONTRACT_LINE_MAX_LENGTH = 300;
export const CONTRACT_PARTY_LINE_MAX_LENGTH = 200;
export const CONTRACT_PARTY_ADDRESS_MAX_LENGTH = 500;
export const CONTRACT_OWN_SECTION_LIMIT = 20;
export const CONTRACT_SIGNER_NAME_MAX_LENGTH = 150;
export const CONTRACT_MESSAGE_MAX_LENGTH = 1000;
export const CONTRACT_CHANGES_MAX_LENGTH = 2000;
export const CONTRACT_TEMPLATE_NAME_MAX_LENGTH = 100;
export const CONTRACT_TEMPLATE_LIMIT = 100;
export const CONTRACT_FILE_MAX_BYTES = 25 * 1024 * 1024;
/** Clients one search offers; typing more narrows it. */
export const CONTRACT_CLIENT_OPTIONS = 20;

/** written: made here. pdf: the agency's own PDF, signed here. paper: signed before it was uploaded. */
export const CONTRACT_SOURCES = ["written", "pdf", "paper"] as const;
export const CONTRACT_TYPES = [
  "project",
  "service",
  "consultancy",
  "supply",
  "support",
  "partnership",
  "other",
] as const;

/** What is stored. "ended" is a signed contract whose last day has passed. */
export const CONTRACT_STATUSES = ["draft", "waiting", "changes", "signed"] as const;
export const SHOWN_CONTRACT_STATUSES = [...CONTRACT_STATUSES, "ended"] as const;
/** What a client can see: never a draft. */
export const CLIENT_CONTRACT_STATUSES = ["waiting", "changes", "signed", "ended"] as const;
/** What a list can be narrowed to. "ending" is signed, with its last day close. */
export const CONTRACT_FILTERS = [...SHOWN_CONTRACT_STATUSES, "ending"] as const;
export const CLIENT_CONTRACT_FILTERS = [...CLIENT_CONTRACT_STATUSES, "ending"] as const;
/** How close the last day is when a contract counts as ending. */
export const CONTRACT_ENDING_DAYS = 30;

export const CONTRACT_SORTS = ["newest", "ends", "title"] as const;
export const CONTRACT_SIDES = ["agency", "client"] as const;

/** Days before the end that the team can be reminded. */
export const CONTRACT_REMINDERS = [7, 14, 30, 60] as const;
export const CONTRACT_DEFAULT_REMINDER = 30;

export const CONTRACT_EVENTS = [
  "created",
  "uploaded",
  "sent",
  "opened",
  "changes_requested",
  "taken_back",
  "signed",
  "corrected",
] as const;
