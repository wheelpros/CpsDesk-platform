import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

const REASONS: Record<string, string> = {
  demo_links_full: "sales.demos.errors.full",
  demo_gone: "sales.demos.errors.gone",
  demo_already_sent: "sales.demos.errors.alreadySent",
  demo_site_down: "sales.demos.errors.siteDown",
  demo_not_open: "sales.demos.errors.notOpen",
  email_not_sent: "sales.demos.errors.emailNotSent",
};

/** Why a demo couldn't be shown, made or changed. What a 404 means depends on what was asked for. */
export function demoError(
  error: unknown,
  t: TFunction,
  notFound = "sales.demos.errors.gone",
): string {
  const reason = error instanceof ApiRequestError ? REASONS[error.code] : undefined;
  return reason ? t(reason) : errorMessage(error, t, { 404: notFound });
}
