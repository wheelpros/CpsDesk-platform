import { describe, expect, it } from "vitest";
import { ApiRequestError } from "@/shared/lib/api";
import { emailChangeProblem } from "./email-change-problem";

const refused = (status: number, code: string) => new ApiRequestError(status, code, "");

describe("emailChangeProblem", () => {
  it("gives up on a used link and on an address someone else took", () => {
    expect(emailChangeProblem(refused(410, "link_gone"))).toEqual({
      messageKey: "auth.confirmEmail.gone",
      canRetry: false,
    });
    expect(emailChangeProblem(refused(409, "email_taken"))).toEqual({
      messageKey: "auth.confirmEmail.taken",
      canRetry: false,
    });
  });

  it("offers another try when the link itself may be fine", () => {
    expect(emailChangeProblem(new Error("offline")).canRetry).toBe(true);
    expect(emailChangeProblem(refused(429, "too_many_requests")).canRetry).toBe(true);
    expect(emailChangeProblem(refused(500, "internal_error")).canRetry).toBe(true);
  });
});
