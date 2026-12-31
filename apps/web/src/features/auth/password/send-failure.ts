import { ApiRequestError } from "@/shared/lib/api";

/** Why a reset link couldn't be asked for, as a text key. */
export function sendFailureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 429) return "auth.tooManyLinks";
  return "errors.saveFailed";
}
