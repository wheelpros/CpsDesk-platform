import { ApiRequestError } from "@/shared/lib/api";

/** Why an invitation can't be used right now, and whether asking again could help. */
export interface InvitationProblem {
  messageKey: string;
  canRetry: boolean;
}

export const INCOMPLETE_LINK: InvitationProblem = {
  messageKey: "auth.invitationIncomplete",
  canRetry: false,
};

export function invitationProblem(error: Error): InvitationProblem {
  if (!(error instanceof ApiRequestError)) return { messageKey: "errors.network", canRetry: true };
  if (error.status === 410 || error.status === 400)
    return { messageKey: "auth.invitationGone", canRetry: false };
  if (error.status === 429) return { messageKey: "auth.tooManyAttempts", canRetry: true };
  return { messageKey: "auth.invitationCheckFailed", canRetry: true };
}
