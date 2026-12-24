import { ConflictException, ForbiddenException } from "@nestjs/common";
import { notFound } from "../../core/http/not-found";

/** How an ask, a withdrawal or an answer ended once the record was locked. */
export type ApprovalOutcome = "done" | "gone" | "conflict" | "revised";

export function settle(outcome: ApprovalOutcome, conflict: string): void {
  if (outcome === "gone") throw notFound();
  if (outcome === "conflict") throw new ConflictException(conflict);
  if (outcome === "revised") {
    throw new ConflictException({
      code: "approval_revised",
      message: "The team changed this while you were reading it. Look at the new version first",
    });
  }
}

export const ALREADY_ANSWERED = "Someone already answered, or the team took the request back";

export const notTheOneAsked = () =>
  new ForbiddenException("Someone else on your team was asked to answer");
