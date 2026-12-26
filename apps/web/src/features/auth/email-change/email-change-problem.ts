import { ApiRequestError } from "@/shared/lib/api";
import type { InvitationProblem } from "../invitation/invitation-problem";

export const INCOMPLETE_LINK: InvitationProblem = {
  messageKey: "auth.confirmEmail.gone",
  canRetry: false,
};

/** Why a new email can't be confirmed, and whether asking again could help. */
export function emailChangeProblem(error: Error): InvitationProblem {
  if (!(error instanceof ApiRequestError)) return { messageKey: "errors.network", canRetry: true };
  if (error.status === 410 || error.status === 400) return INCOMPLETE_LINK;
  if (error.status === 409) return { messageKey: "auth.confirmEmail.taken", canRetry: false };
  if (error.status === 429) return { messageKey: "auth.tooManyAttempts", canRetry: true };
  return { messageKey: "auth.invitationCheckFailed", canRetry: true };
}
