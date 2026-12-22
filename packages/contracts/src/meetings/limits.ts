export const MEETING_TOPIC_MAX_LENGTH = 200;
export const MEETING_NOTES_MAX_LENGTH = 2000;
export const MEETING_MESSAGE_MAX_LENGTH = 1000;
export const MEETING_CANCEL_REASON_MAX_LENGTH = 500;
/** How long a cancelled or declined meeting stays on the Cancelled lists. */
export const CALLED_OFF_LIST_DAYS = 30;
export const GUEST_NAME_MAX_LENGTH = 150;
export const TIME_OFF_LABEL_MAX_LENGTH = 120;
export const TIME_OFF_LIMIT = 50;
/** Ranges a staff member can set on one weekday. */
export const DAY_RANGE_LIMIT = 4;

export const MEETING_DURATIONS = [15, 30, 45, 60, 90, 120] as const;
export const SLOT_MINUTES = [15, 30, 45, 60] as const;
export const BOOKING_WINDOW_DAYS = [7, 14, 30] as const;
export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export const MEETING_STATUSES = ["pending", "confirmed", "declined", "cancelled"] as const;
export const MEETING_SOURCES = ["direct", "proposal", "request", "booking"] as const;
export const BOOKING_REQUEST_STATUSES = ["open", "picked", "closed", "cancelled"] as const;
