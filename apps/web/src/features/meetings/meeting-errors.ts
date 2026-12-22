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

/** A meeting that can't be opened from its link: gone, or not the reader's to see any more. */
export const linkedMeetingError = (error: unknown, t: TFunction) =>
  errorMessage(error, t, { 404: "meetings.errors.gone", 403: "meetings.errors.gone" });

export const isClash = (error: unknown) =>
  error instanceof ApiRequestError && error.code === "meeting_clash";
