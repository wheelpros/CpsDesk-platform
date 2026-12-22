const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;

/** Soon at first, for a passing fault; then spread out, for a mail server that is down. */
const RETRY_DELAYS_MS = [30 * SECOND_MS, 2 * MINUTE_MS, 10 * MINUTE_MS, 60 * MINUTE_MS];

/** How long to wait after this many earlier failures, or null to give up. */
export const retryDelay = (failures: number): number | null => RETRY_DELAYS_MS[failures] ?? null;

/** The mail server refused this message for good (5xx), such as for an address that doesn't exist. */
export function isPermanentFailure(error: unknown): boolean {
  const { code, responseCode } = error as { code?: unknown; responseCode?: unknown };
  // A refused login is also 5xx, but it is ours to fix, not the message's fault.
  if (code === "EAUTH") return false;
  return typeof responseCode === "number" && responseCode >= 500;
}
