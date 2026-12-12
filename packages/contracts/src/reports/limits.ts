export const REPORT_TITLE_MAX_LENGTH = 200;
export const REPORT_DETAILS_MAX_LENGTH = 2000;
/** An activity's outcome and each end-of-day answer. */
export const REPORT_ANSWER_MAX_LENGTH = 5000;
/** A reviewer's note, and their feedback on one activity. */
export const REPORT_FEEDBACK_MAX_LENGTH = 2000;
export const REPORT_ACTIVITY_LIMIT = 30;
export const REPORT_REVIEWER_LIMIT = 10;
/** People one request can go to; each gets a copy of their own. */
export const REPORT_PEOPLE_LIMIT = 30;
/** Files per report, each up to DOCUMENT_MAX_BYTES. */
export const REPORT_FILE_LIMIT = 5;

export const REPORT_WORK_STATUSES = ["todo", "in_progress", "follow_up", "done"] as const;
export const REPORT_CHALLENGE_PRIORITIES = ["low", "medium", "high"] as const;
export const REPORT_VERDICTS = ["approved", "changes"] as const;
/** Where a report stands: not started, being filled in, with its reviewers, sent back, or finished. */
export const REPORT_STAGES = ["todo", "progress", "review", "changes", "reviewed"] as const;
/** The Team list's status filter: a stage, or one of the groups its tiles count. */
export const REPORT_STATUS_FILTERS = [...REPORT_STAGES, "unsent", "overdue"] as const;
