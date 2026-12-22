/* What a client's approval can be, for the posts and the phases sent to them. */
export const APPROVAL_STATES = ["pending", "approved", "changes_requested", "edited"] as const;
export const APPROVAL_OUTCOMES = ["approved", "changes_requested", "withdrawn"] as const;
