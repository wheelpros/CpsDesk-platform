import { describe, expect, it } from "vitest";
import { ApiRequestError } from "@/shared/lib/api";
import { invitationProblem } from "./invitation-problem";

const failure = (status: number) => new ApiRequestError(status, "code", "message");

describe("invitationProblem", () => {
  it.each([400, 410])("treats %i as an invitation that is over", (status) => {
    expect(invitationProblem(failure(status))).toEqual({
      messageKey: "auth.invitationGone",
      canRetry: false,
    });
  });

  it.each([
    [429, "auth.tooManyAttempts"],
    [500, "auth.invitationCheckFailed"],
  ])("offers another try after %i", (status, messageKey) => {
    expect(invitationProblem(failure(status))).toEqual({ messageKey, canRetry: true });
  });

  it("offers another try when the server can't be reached", () => {
    expect(invitationProblem(new TypeError("Failed to fetch"))).toEqual({
      messageKey: "errors.network",
      canRetry: true,
    });
  });
});
