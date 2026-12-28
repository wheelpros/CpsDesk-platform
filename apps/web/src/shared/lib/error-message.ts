import type { TFunction } from "i18next";
import { ApiRequestError } from "./api";

/** What a visitor's demo answers on any page, whatever the page makes of the status. */
const DEMO_LIMITS: Record<string, string> = {
  demo_refused: "demo.refused",
  demo_limit_reached: "demo.limitReached",
};

/**
 * The sentence to show for a failed request, in the reader's language. The
 * API's own messages are English, so pages map the statuses they expect
 * (409, 413, ...) to their own keys; anything else gets the fallback.
 */
export function errorMessage(
  error: unknown,
  t: TFunction,
  byStatus: Partial<Record<number, string>> = {},
  fallback = "errors.saveFailed",
): string {
  if (!(error instanceof ApiRequestError)) return t("errors.network");
  if (Object.hasOwn(DEMO_LIMITS, error.code)) return t(DEMO_LIMITS[error.code]!);
  return t(byStatus[error.status] ?? fallback);
}
