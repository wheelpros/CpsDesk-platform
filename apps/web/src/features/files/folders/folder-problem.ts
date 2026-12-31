import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

/** Why a folder's name wasn't taken, in the reader's language. */
export const folderProblem = (error: unknown, t: TFunction): string =>
  error instanceof ApiRequestError && error.code === "folder_exists"
    ? t("files.errors.folderExists")
    : errorMessage(error, t);
