import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

/** Why a report or its plan wasn't saved. */
export function saveProblem(error: unknown, t: TFunction): string | null {
  if (!error) return null;
  if (error instanceof ApiRequestError && error.code === "activity_started") {
    return t("reports.form.activityStarted");
  }
  return errorMessage(error, t, { 403: "errors.noAccess", 409: "reports.form.stale" });
}
