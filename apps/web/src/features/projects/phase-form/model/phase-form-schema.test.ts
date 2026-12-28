import { describe, expect, it } from "vitest";
import { stepsWithErrors } from "@/shared/ui/form-steps/steps";
import { emptyPhase, phaseForm, phaseFormFor } from "./phase-form-schema";
import { PHASE_STEP_FIELDS, PHASE_STEPS } from "./phase-steps";

const own = { userId: "me" };

const values = (overrides: Partial<ReturnType<typeof emptyPhase>> = {}) => ({
  ...emptyPhase(own),
  title: "Kick-off",
  ...overrides,
});

describe("the phase's own rules", () => {
  const messages = (overrides: Partial<ReturnType<typeof emptyPhase>>) => {
    const result = phaseFormFor({ today: "2026-11-23", own }).safeParse(values(overrides));
    if (result.success) return {};
    return Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]));
  };

  it("says when the description is too long, by its text", () => {
    const words = "a".repeat(2000);
    expect(messages({ description: `<p><strong>${words}</strong></p>` })).toEqual({});
    expect(messages({ description: `<p>${words}b</p>` })).toEqual({
      description: "shared.tooLong",
    });
  });

  it("needs a time once a date is picked", () => {
    expect(messages({ date: "2026-12-03" })).toEqual({ time: "workForm.timeRequired" });
    expect(messages({ date: "2026-12-03", time: "09:30" })).toEqual({});
  });
});

describe("the phase steps", () => {
  it("marks the steps holding failed fields, in order", () => {
    const result = phaseForm.safeParse(
      values({ title: " ", link: "ftp://x", notes: "x".repeat(20_000) }),
    );
    expect(result.success).toBe(false);
    const errors = Object.fromEntries(
      result.error!.issues.map((issue) => [issue.path[0], { message: issue.message }]),
    );
    expect(stepsWithErrors(PHASE_STEPS, PHASE_STEP_FIELDS, errors)).toEqual(["details", "team"]);
  });
});
