/**
 * Per address. A code is 128 random bits, so this only keeps a script from
 * hammering; it leaves room for an office opening its link behind one address.
 */
export const DEMO_ENTRY_RATE_LIMIT = { rateLimit: { max: 60, timeWindow: "15 minutes" } };
