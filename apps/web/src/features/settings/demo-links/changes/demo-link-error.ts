import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

const REASONS: Record<string, string> = {
  demo_links_full: "settings.demoLinks.errors.full",
  demo_gone: "settings.demoLinks.errors.gone",
};

/** Why a demo couldn't be made or changed. */
export function demoLinkError(error: unknown, t: TFunction): string {
  const reason = error instanceof ApiRequestError ? REASONS[error.code] : undefined;
  return reason ? t(reason) : errorMessage(error, t, { 404: "settings.demoLinks.errors.gone" });
}
