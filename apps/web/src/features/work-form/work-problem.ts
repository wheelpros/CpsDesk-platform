import type { TFunction } from "i18next";
import { errorMessage } from "@/shared/lib/error-message";

/** Why a post or phase wasn't saved. */
export const workProblem = (error: unknown, t: TFunction): string | null =>
  error ? errorMessage(error, t, { 403: "errors.noAccess", 409: "workForm.stale" }) : null;
