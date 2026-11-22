import type { TFunction } from "i18next";
import { ApiRequestError } from "./api";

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
  return t(byStatus[error.status] ?? fallback);
}
