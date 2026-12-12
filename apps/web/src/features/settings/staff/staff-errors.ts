import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

/** Codes the staff and permission rules answer with; each has its own sentence. */
const KNOWN = new Set([
  "director.edit",
  "director.role",
  "director.manager",
  "director.active",
  "director.permissions",
  "self.role",
  "self.manager",
  "self.active",
  "self.permissions",
  "holds_director_permission",
  "director_only_permission",
  "own_role",
  "reports_to_loop",
  "email_taken",
  "already_joined",
]);

/** Why a staff or permission change was refused, in the reader's language. */
export function staffErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof ApiRequestError && KNOWN.has(error.code)) {
    return t(`settings.refusals.${error.code.replace(".", "_")}`);
  }
  return errorMessage(error, t);
}
