import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

/** The API's meeting errors, in the reader's words. Two 409s are told apart by their code. */
export function meetingError(error: unknown, t: TFunction): string {
  if (error instanceof ApiRequestError) {
    if (error.code === "slot_taken") return t("meetings.errors.slotTaken");
    if (error.code === "meeting_clash") return t("meetings.form.clash");
    if (error.code === "time_passed") return t("meetings.errors.passed");
    if (error.code === "no_owner") return t("meetings.errors.noOwner");
  }
  return errorMessage(error, t, { 409: "meetings.errors.stale", 403: "meetings.errors.forbidden" });
}

export const isClash = (error: unknown) =>
  error instanceof ApiRequestError && error.code === "meeting_clash";
