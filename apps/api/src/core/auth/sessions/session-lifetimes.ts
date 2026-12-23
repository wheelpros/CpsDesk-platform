const HOUR_MS = 60 * 60 * 1000;

/** Signed out after this long without a request. */
export const IDLE_TIMEOUT_MS = 12 * HOUR_MS;
/** Signed out after this long no matter what. */
export const ABSOLUTE_TIMEOUT_MS = 7 * 24 * HOUR_MS;
