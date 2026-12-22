import { describe, expect, it } from "vitest";
import { stepsWithErrors } from "@/shared/ui/form-steps/steps";
import { emptyPhase, phaseBodyOf, phaseForm } from "./phase-form-schema";
import { PHASE_STEP_FIELDS, PHASE_STEPS } from "./phase-steps";

const values = (overrides: Partial<ReturnType<typeof emptyPhase>> = {}) => ({
  ...emptyPhase(),
  title: "Kick-off",
  ...overrides,
});

describe("the phase body sent to the API", () => {
  it("publishes now without a date, and on its date with one", () => {
    expect(phaseBodyOf(values(), "publish")).toMatchObject({
      date: null,
      time: null,
      publishNow: true,
    });
    expect(phaseBodyOf(values({ date: "2026-12-03", time: "09:30" }), "publish")).toMatchObject({
      date: "2026-12-03",
      time: "09:30",
      publishNow: false,
    });
  });

  it("keeps a draft without a date, whatever was picked", () => {
    expect(phaseBodyOf(values({ date: "2026-12-03", time: "09:30" }), "draft")).toMatchObject({
      date: null,
      time: null,
      publishNow: false,
    });
  });

  it("sends a status only where the editor changed it", () => {
    const body = phaseBodyOf(
      values({
        teammates: [
          { userId: "u1", status: "done", requireEstimate: false },
          { userId: "u2", status: "in_progress", requireEstimate: true },
          { userId: "u3", status: "todo", requireEstimate: false },
        ],
      }),
      "publish",
      [
        { id: "u1", status: "done" },
        { id: "u2", status: "todo" },
      ],
    );
    expect(body.teammates).toEqual([
      { userId: "u1", requireEstimate: false },
      { userId: "u2", status: "in_progress", requireEstimate: true },
      { userId: "u3", status: "todo", requireEstimate: false },
    ]);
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
