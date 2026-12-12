import { MAX_LOGIN_SLIDES } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

/** Why a slide didn't save; a full slideshow says how many it holds. */
export function slideErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof ApiRequestError && error.status === 409) {
    return t("settings.slides.full", { count: MAX_LOGIN_SLIDES });
  }
  return errorMessage(error, t, {
    413: "settings.slides.imageTooBig",
    415: "projects.files.imageType",
  });
}
